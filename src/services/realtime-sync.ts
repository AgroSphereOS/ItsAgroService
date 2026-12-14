import { useEffect, useState } from 'react';
import { useToast } from '../providers/toast-provider';
import { aplicarValorExterno } from '../hooks/use-persistent-state';
import {
  ehSoAcrescimo, podeAcrescentarEntidade, podeEscreverEntidade, podeLerEntidade, type Perfil,
} from '../config/access';

/**
 * Sincronização em tempo real com o Neon (via /api/sync no Vercel).
 *
 * - Cobre TODAS as chaves de dados do app: coleções, objetos de
 *   configuração, valores de tema e listas de texto simples.
 * - A cada ciclo: baixa o que mudou no servidor e envia o que mudou aqui.
 * - Conflitos usam last-write-wins por entidade (carimbo mais novo vence).
 * - Exclusões usam concorrência otimista no servidor: se outra origem
 *   alterou a entidade no meio do caminho, nada é apagado e o cliente
 *   baixa o estado atual antes de tentar de novo.
 * - Sem API acessível (ex.: `vite preview` local), o app segue 100% local.
 * - Só baixa e envia as entidades que o perfil logado pode ler/gravar
 *   (`config/access.ts`). O servidor aplica as mesmas regras de novo.
 */

export type SyncStatus = 'local' | 'checking' | 'online' | 'syncing' | 'error';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';
const INTERVALO = Number(import.meta.env.VITE_SYNC_INTERVAL_MS ?? 5000) || 5000;
const ATIVO = (import.meta.env.VITE_SYNC_ENABLED ?? 'true') !== 'false';
const META_CHAVE = 'agrosphere.sync.meta.v1';
const LIMITE_AUDITORIA = 500;

type FormatoValor = 'lista' | 'objeto' | 'texto' | 'textos';

interface DefinicaoEntidade {
  chave: string;
  formato: FormatoValor;
}

/** Entidade remota -> chave local + formato do valor armazenado. */
export const ENTIDADES: Record<string, DefinicaoEntidade> = {
  users: { chave: 'agrosphere.cadastros.usuarios', formato: 'lista' },
  clients: { chave: 'agrosphere.cadastros.clientes', formato: 'lista' },
  employees: { chave: 'agrosphere.cadastros.funcionarios', formato: 'lista' },
  roles: { chave: 'agrosphere.cadastros.cargos', formato: 'lista' },
  suppliers: { chave: 'agrosphere.cadastros.fornecedores', formato: 'lista' },
  banks: { chave: 'agrosphere.cadastros.bancos', formato: 'lista' },
  asset_categories: { chave: 'agrosphere.cadastros.categorias-ativos', formato: 'lista' },
  brands: { chave: 'agrosphere.cadastros.marcas', formato: 'lista' },
  bank_accounts: { chave: 'agrosphere.admin.contas', formato: 'lista' },
  expense_cards: { chave: 'agrosphere.admin.cartoes', formato: 'lista' },
  // Nomes alinhados ao esquema já existente no banco, evitando duplicidade.
  payable_categories: { chave: 'agrosphere.admin.rubricas', formato: 'lista' },
  payable_doc_types: { chave: 'agrosphere.admin.tipos-doc', formato: 'lista' },
  goals: { chave: 'agrosphere.admin.metas', formato: 'lista' },
  coordinations: { chave: 'agrosphere.op.coordenacoes', formato: 'lista' },
  supervisions: { chave: 'agrosphere.op.supervisoes', formato: 'lista' },
  branches: { chave: 'agrosphere.op.vinculos', formato: 'lista' },
  service_locations: { chave: 'agrosphere.op.locais', formato: 'lista' },
  service_location_types: { chave: 'agrosphere.op.tipos-local', formato: 'lista' },
  file_types: { chave: 'agrosphere.op.tipos-arquivo', formato: 'lista' },
  pending_types: { chave: 'agrosphere.op.tipos-pendencia', formato: 'lista' },
  producers: { chave: 'agrosphere.op.produtores', formato: 'lista' },
  products: { chave: 'agrosphere.op.produtos', formato: 'lista' },
  product_types: { chave: 'agrosphere.op.tipos-produto', formato: 'lista' },
  carriers: { chave: 'agrosphere.op.transportadoras', formato: 'lista' },
  audit_results: { chave: 'agrosphere.op.resultados', formato: 'lista' },
  seeds: { chave: 'agrosphere.op.sementes', formato: 'lista' },
  services: { chave: 'agrosphere.op.servicos', formato: 'lista' },
  toll_tags: { chave: 'agrosphere.op.tags', formato: 'lista' },
  notifications: { chave: 'agrosphere.notifications', formato: 'lista' },
  report_exports: { chave: 'agrosphere.relatorios.exportacoes', formato: 'lista' },
  recent_pages: { chave: 'agrosphere.navigation.recent', formato: 'lista' },
  activity_log: { chave: 'agrosphere.audit-logs', formato: 'lista' },
  /* Configurações: objetos singulares e listas de texto simples. */
  workspace_settings: { chave: 'agrosphere.preferences', formato: 'objeto' },
  theme: { chave: 'agrosphere.theme', formato: 'texto' },
  onboarding_steps: { chave: 'agrosphere.onboarding', formato: 'textos' },
  dashboard_widgets: { chave: 'agrosphere.gestao.widgets', formato: 'textos' },
};

/** Entidade remota correspondente a uma chave do localStorage. */
export function entidadeDaChave(chave: string): string | null {
  for (const [entidade, definicao] of Object.entries(ENTIDADES)) if (definicao.chave === chave) return entidade;
  return null;
}

/** Chaves que continuam no navegador quando outra pessoa entra (preferências do aparelho). */
const PRESERVAR_AO_TROCAR_USUARIO = new Set(['agrosphere.theme', 'agrosphere.preferences', 'agrosphere.onboarding']);

/**
 * Apaga deste navegador os dados de trabalho baixados pela sessão anterior.
 * Chamado ao sair e quando outra pessoa entra: assim um cliente nunca
 * encontra no navegador o que a gerência baixou antes dele.
 */
export function limparDadosLocais() {
  try {
    for (const definicao of Object.values(ENTIDADES)) {
      if (!PRESERVAR_AO_TROCAR_USUARIO.has(definicao.chave)) localStorage.removeItem(definicao.chave);
    }
    localStorage.removeItem(META_CHAVE);
    localStorage.removeItem('agrosphere.dados');
  } catch {
    // Sem armazenamento não há o que limpar.
  }
}

/** Entidades cujo conteúdo é confidencial ao dispositivo (não viajam). */
const SOMENTE_LOCAL = new Set(['agrosphere.sync.meta.v1']);

interface MetaEntidade {
  hash: string;
  localAt: number;
  serverSeen: number;
}

interface MetaSync {
  entities: Record<string, MetaEntidade>;
  lastPull: number;
}

interface LinhaRemota {
  entity: string;
  id: string;
  data: Record<string, unknown>;
  updatedAt: string;
}

function hashTexto(texto: string): string {
  let h = 5381;
  for (let i = 0; i < texto.length; i += 1) h = ((h << 5) + h + texto.charCodeAt(i)) | 0;
  return String(h);
}

function lerBruto(chave: string): unknown {
  try {
    const armazenado = localStorage.getItem(chave);
    return armazenado === null ? null : JSON.parse(armazenado);
  } catch {
    return null;
  }
}

/**
 * Converte o valor local no formato normalizado de linhas do banco.
 * - lista   -> registros com id (comportamento original)
 * - objeto  -> singleton `{ id, ...dados }`
 * - texto   -> singleton `{ id, valor }`
 * - textos  -> um registro por item de texto
 */
function paraLinhas(bruto: unknown, formato: FormatoValor): Record<string, unknown>[] {
  if (bruto === null || bruto === undefined) return [];
  switch (formato) {
    case 'lista': {
      if (!Array.isArray(bruto)) return [];
      return bruto
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
        .map((item) => ({ ...item, id: String(item.id ?? '') }))
        .filter((item) => typeof item.id === 'string' && item.id.length > 0);
    }
    case 'objeto':
      return typeof bruto === 'object' && !Array.isArray(bruto)
        ? [{ id: '__config__', ...(bruto as Record<string, unknown>) }]
        : [];
    case 'texto':
      return [{ id: '__valor__', valor: bruto }];
    case 'textos': {
      if (!Array.isArray(bruto)) return [];
      return bruto.map((item) => ({ id: String(item), valor: item }));
    }
    default:
      return [];
  }
}

/** Reverte as linhas para o formato original da chave. */
function dasLinhas(linhas: Record<string, unknown>[], formato: FormatoValor): unknown {
  switch (formato) {
    case 'lista':
      return linhas;
    case 'objeto': {
      const [config] = linhas;
      if (!config) return null;
      const { id: _id, ...resto } = config;
      return resto;
    }
    case 'texto':
      return linhas[0]?.valor ?? null;
    case 'textos':
      return linhas.map((linha) => linha.valor);
    default:
      return null;
  }
}

function lerMeta(): MetaSync {
  try {
    const bruto = localStorage.getItem(META_CHAVE);
    if (!bruto) return { entities: {}, lastPull: 0 };
    const valor = JSON.parse(bruto) as MetaSync;
    if (!valor || typeof valor !== 'object') return { entities: {}, lastPull: 0 };
    return { entities: valor.entities ?? {}, lastPull: Number(valor.lastPull) || 0 };
  } catch {
    return { entities: {}, lastPull: 0 };
  }
}

function salvarMeta(meta: MetaSync) {
  try {
    localStorage.setItem(META_CHAVE, JSON.stringify(meta));
  } catch {
    // Sem armazenamento, a sincronização segue somente em memória nesta sessão.
  }
}

class ErroSessao extends Error {}

async function buscarJson(url: string, init?: RequestInit, timeoutMs = 6000): Promise<any> {
  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), timeoutMs);
  try {
    const resposta = await fetch(url, { credentials: 'same-origin', ...init, signal: controle.signal });
    if (resposta.status === 401 || resposta.status === 403) throw new ErroSessao(`HTTP ${resposta.status}`);
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    return (await resposta.json()) as any;
  } finally {
    clearTimeout(timer);
  }
}

/* ------------------------- status global ------------------------- */

let statusAtual: SyncStatus = 'local';
const ouvintesStatus = new Set<(status: SyncStatus) => void>();

function definirStatus(status: SyncStatus) {
  if (statusAtual === status) return;
  statusAtual = status;
  ouvintesStatus.forEach((ouvinte) => ouvinte(status));
}

export function useSyncStatus(): SyncStatus {
  const [status, setStatus] = useState<SyncStatus>(statusAtual);
  useEffect(() => {
    ouvintesStatus.add(setStatus);
    return () => { ouvintesStatus.delete(setStatus); };
  }, []);
  return status;
}

/* --------------------------- ciclo --------------------------- */

interface RealtimeSyncProps {
  perfil: Perfil;
  /** Chamado quando o servidor recusa a sessão (expirou ou foi encerrada). */
  aoPerderSessao: () => void;
}

export function RealtimeSync({ perfil, aoPerderSessao }: RealtimeSyncProps) {
  const { toast } = useToast();

  useEffect(() => {
    if (!ATIVO) return;
    // Entidades que este perfil troca com o banco.
    const sincronizadas = Object.entries(ENTIDADES).filter(([entidade]) =>
      podeLerEntidade(perfil, entidade) || podeAcrescentarEntidade(perfil, entidade));
    let ativo = true;
    let emAndamento = false;
    let ultimaChecagem = 0;
    let online = false;
    let avisouOnline = false;
    let falhasConsecutivas = 0;
    let timer: number | undefined;

    const ciclo = async () => {
      if (!ativo || emAndamento || document.hidden) return;
      emAndamento = true;
      try {
        const agora = Date.now();
        if (agora - ultimaChecagem > 30_000) {
          ultimaChecagem = agora;
          definirStatus('checking');
          try {
            const saude = await buscarJson(`${API_BASE}/api/health`, undefined, 4000);
            online = saude?.ok === true;
          } catch {
            online = false;
          }
          if (!online) {
            falhasConsecutivas += 1;
            definirStatus(falhasConsecutivas >= 2 ? 'error' : 'local');
            return;
          }
          falhasConsecutivas = 0;
          definirStatus('syncing');
          if (!avisouOnline) {
            avisouOnline = true;
            toast({
              title: 'Banco de dados conectado',
              description: 'Tudo sincronizado em tempo real com o Neon.',
            });
          }
        }
        if (!online) return;
        definirStatus('syncing');

        const meta = lerMeta();
        const metaEntidade = (entidade: string): MetaEntidade =>
          meta.entities[entidade] ?? { hash: '', localAt: 0, serverSeen: 0 };

        // 1. Baixa o que mudou no servidor desde a última leitura.
        const pull = await buscarJson(
          `${API_BASE}/api/sync?since=${encodeURIComponent(new Date(meta.lastPull).toISOString())}`,
        );
        const serverTime = Date.parse(pull?.serverTime) || Date.now();
        const linhas: LinhaRemota[] = Array.isArray(pull?.rows) ? pull.rows : [];
        const porEntidade = new Map<string, LinhaRemota[]>();
        for (const linha of linhas) {
          if (!ENTIDADES[linha.entity]) continue;
          const lista = porEntidade.get(linha.entity) ?? [];
          lista.push(linha);
          porEntidade.set(linha.entity, lista);
        }

        for (const [entidade, definicao] of sincronizadas) {
          if (!podeLerEntidade(perfil, entidade)) continue;
          const bruto = lerBruto(definicao.chave);
          const locais = paraLinhas(bruto, definicao.formato);
          const estado = metaEntidade(entidade);
          const remotas = porEntidade.get(entidade) ?? [];
          const maxServidor = remotas.reduce(
            (max, linha) => Math.max(max, Date.parse(linha.updatedAt) || 0),
            estado.serverSeen,
          );
          const mudouLocal = hashTexto(JSON.stringify(locais)) !== estado.hash;
          const mudouRemoto = maxServidor > estado.serverSeen;

          if (mudouRemoto && (!mudouLocal || maxServidor > estado.localAt)) {
            // Primeira conexão com dados no servidor: adota a verdade
            // remota por completo, evitando duplicar as seeds locais.
            // Conexões seguintes mesclam por id, preservando edições locais.
            const primeiraConexao = estado.hash === '' && remotas.length > 0;
            const mescladas = new Map<string, Record<string, unknown>>();
            if (!primeiraConexao) for (const item of locais) mescladas.set(String(item.id), item);
            for (const linha of remotas) mescladas.set(linha.id, { ...linha.data, id: linha.id });
            const aplicadas = [...mescladas.values()];
            const restaurado = dasLinhas(aplicadas, definicao.formato);
            if (restaurado !== null) aplicarValorExterno(definicao.chave, restaurado);
            meta.entities[entidade] = {
              hash: hashTexto(JSON.stringify(aplicadas)),
              localAt: estado.localAt,
              serverSeen: maxServidor,
            };
          } else if (mudouRemoto) {
            meta.entities[entidade] = { ...estado, serverSeen: maxServidor };
          }
        }
        meta.lastPull = serverTime;

        // 2. Envia o que mudou nesta origem.
        const writes: { entity: string; id: string; data: Record<string, unknown>; updatedAt: string }[] = [];
        const replace: { entity: string; ids: string[]; knownServerTime: string }[] = [];
        const agoraIso = new Date().toISOString();
        for (const [entidade, definicao] of sincronizadas) {
          if (SOMENTE_LOCAL.has(definicao.chave) || !podeAcrescentarEntidade(perfil, entidade)) continue;
          let locais = paraLinhas(lerBruto(definicao.chave), definicao.formato);
          if (entidade === 'activity_log') locais = locais.slice(-LIMITE_AUDITORIA);
          const estado = meta.entities[entidade] ?? { hash: '', localAt: 0, serverSeen: 0 };
          if (hashTexto(JSON.stringify(locais)) === estado.hash) continue;
          for (const item of locais) {
            writes.push({ entity: entidade, id: String(item.id), data: item, updatedAt: agoraIso });
          }
          // Exclusões só para quem grava e enxerga a entidade inteira.
          if (!ehSoAcrescimo(entidade) && podeEscreverEntidade(perfil, entidade) && podeLerEntidade(perfil, entidade)) replace.push({
            entity: entidade,
            ids: locais.map((item) => String(item.id)),
            knownServerTime: new Date(estado.serverSeen).toISOString(),
          });
          meta.entities[entidade] = {
            hash: hashTexto(JSON.stringify(locais)),
            localAt: Date.now(),
            serverSeen: estado.serverSeen,
          };
        }
        if (writes.length || replace.length) {
          const resposta = await buscarJson(`${API_BASE}/api/sync`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ writes, replace }),
          });
          const tempoServidor = Date.parse(resposta?.serverTime) || Date.now();
          for (const entidade of Object.keys(meta.entities)) {
            if (Array.isArray(resposta?.skipped) && resposta.skipped.includes(entidade)) continue;
            meta.entities[entidade] = { ...meta.entities[entidade], serverSeen: tempoServidor };
          }
          meta.lastPull = tempoServidor;
        }

        salvarMeta(meta);
        falhasConsecutivas = 0;
        definirStatus('online');
      } catch (erro) {
        if (erro instanceof ErroSessao) {
          ativo = false;
          definirStatus('local');
          aoPerderSessao();
          return;
        }
        falhasConsecutivas += 1;
        definirStatus(falhasConsecutivas >= 2 ? 'error' : (online ? 'syncing' : 'local'));
        if (falhasConsecutivas >= 2) online = false;
        ultimaChecagem = 0;
      } finally {
        emAndamento = false;
      }
    };

    void ciclo();
    timer = window.setInterval(ciclo, INTERVALO);
    const aoFocar = () => { if (!document.hidden) void ciclo(); };
    const aoMudarStorage = () => { void ciclo(); };
    document.addEventListener('visibilitychange', aoFocar);
    window.addEventListener('storage', aoMudarStorage);
    return () => {
      ativo = false;
      if (timer) window.clearInterval(timer);
      document.removeEventListener('visibilitychange', aoFocar);
      window.removeEventListener('storage', aoMudarStorage);
    };
  }, [toast, perfil, aoPerderSessao]);

  return null;
}
