import type { AuditLogRecord } from '../data/administracao-data';
import { aplicarValorExterno } from '../hooks/use-persistent-state';

/**
 * Trilha de auditoria fora do React.
 *
 * Qualquer alteração registrada aqui é gravada na chave de log já
 * sincronizada com o banco — portanto o registro aparece na aba de
 * Histórico imediatamente e é enviado ao servidor no próximo ciclo.
 *
 * Fica no service (e não no provider) de propósito: o hook de persistência
 * usa esta mesma camada, então ela precisa ser chamável por ele sem
 * depender de contexto de React.
 */

export const AUDIT_CHAVE = 'agrosphere.audit-logs';
const LIMITE = 500;
let usuarioAtual = 'Sistema';

/** Quem está logado, para registros feitos fora do fluxo normal. */
export function usuarioDaAuditoria() {
  return usuarioAtual;
}

/** Nome gravado nos próximos registros (o usuário logado). O servidor confirma o autor. */
export function definirUsuarioAuditoria(nome: string) {
  usuarioAtual = nome || 'Sistema';
}
const RELOGIO_CANAL = 'agrosphere.relogio';

type Ouvinte = () => void;
const ouvintes = new Set<Ouvinte>();

/** Permite ao AuditLogProvider assinar mudanças vindas de qualquer origem. */
export function aoMudarAuditoria(callback: Ouvinte): () => void {
  ouvintes.add(callback);
  return () => { ouvintes.delete(callback); };
}

function lerLogs(): AuditLogRecord[] {
  try {
    const bruto = localStorage.getItem(AUDIT_CHAVE);
    if (!bruto) return [];
    const valor: unknown = JSON.parse(bruto);
    return Array.isArray(valor) ? (valor as AuditLogRecord[]) : [];
  } catch {
    return [];
  }
}

let canal: BroadcastChannel | null = null;
function notificarOutrasAbas(conteudo: unknown) {
  if (canal === null && typeof BroadcastChannel !== 'undefined') {
    try {
      canal = new BroadcastChannel(RELOGIO_CANAL);
    } catch {
      canal = null;
    }
  }
  canal?.postMessage({ chave: AUDIT_CHAVE, valor: conteudo });
}

export interface EntradaAuditoria {
  acao: string;
  modulo: string;
  descricao: string;
  tipo: AuditLogRecord['tipo'];
  registro?: AuditLogRecord['registro'];
  alteracoes?: AuditLogRecord['alteracoes'];
}

/** Registra uma ação na trilha, na própria ordem cronológica. */
export function registrarAuditoria(entrada: EntradaAuditoria): AuditLogRecord {
  const registro: AuditLogRecord = {
    id: crypto.randomUUID(),
    usuario: usuarioAtual,
    dataHora: new Date().toISOString(),
    acao: entrada.acao,
    modulo: entrada.modulo,
    descricao: entrada.descricao,
    tipo: entrada.tipo,
    ...(entrada.registro ? { registro: entrada.registro } : {}),
    ...(entrada.alteracoes?.length ? { alteracoes: entrada.alteracoes } : {}),
  };
  const atual = [registro, ...lerLogs()].slice(0, LIMITE);
  try {
    localStorage.setItem(AUDIT_CHAVE, JSON.stringify(atual));
  } catch {
    // Sem armazenamento, o registro ainda é notificado aos ouvintes desta sessão.
  }
  aplicarValorExterno(AUDIT_CHAVE, atual);
  notificarOutrasAbas(atual);
  ouvintes.forEach((ouvinte) => ouvinte());
  return registro;
}

/** Linha do tempo de um registro (mais recente primeiro). */
export function historicoDoRegistro(chave: string, id: string): AuditLogRecord[] {
  return lerLogs().filter((l) => l.registro?.chave === chave && l.registro.id === id);
}
