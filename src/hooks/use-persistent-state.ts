import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { publicarAlteracao } from './use-live-status';
import { registrarAuditoria, type EntradaAuditoria } from '../services/audit-logger';
import { obterAuditoria } from '../config/audit-map';

type Validador<T> = (value: unknown) => value is T;
type Ouvinte = (value: unknown) => void;

/**
 * Estado persistente reativo.
 *
 * Toda alteração é propagada imediatamente para as demais telas e abas abertas
 * e — quando a chave tem definição em `audit-map.ts` — registrada
 * automaticamente na trilha de auditoria antes de ser sincronizada.
 *
 * Mudanças vindas do servidor (aplicação remota) não geram novo registro,
 * evitando eco infinito entre origens.
 */
const ouvintes = new Map<string, Set<Ouvinte>>();
let canal: BroadcastChannel | null = null;
let aplicandoRemoto = false;

/** Marca uma mutação como vinda do servidor para não gerar auditoria nova. */
function comOrigemRemota<T>(executar: () => T): T {
  aplicandoRemoto = true;
  try {
    return executar();
  } finally {
    aplicandoRemoto = false;
  }
}

export { aplicandoRemoto };

/**
 * Guarda de escrita por perfil. Quando definida e a chave não puder ser
 * alterada pelo perfil logado, a alteração é descartada antes de chegar
 * ao armazenamento, à auditoria ou à sincronização.
 */
let guardaEscrita: ((chave: string) => boolean) | null = null;
let aoBloquearEscrita: ((chave: string) => void) | null = null;

export function definirGuardaEscrita(guarda: ((chave: string) => boolean) | null, aoBloquear?: (chave: string) => void) {
  guardaEscrita = guarda;
  aoBloquearEscrita = aoBloquear ?? null;
}

function obterCanal(): BroadcastChannel | null {
  if (canal) return canal;
  if (typeof BroadcastChannel === 'undefined') return null;
  try {
    canal = new BroadcastChannel('agrosphere.relogio');
    canal.onmessage = (event: MessageEvent) => {
      const mensagem = event.data as { chave?: string; valor?: unknown } | null;
      if (!mensagem?.chave) return;
      ouvintes.get(mensagem.chave)?.forEach((ouvinte) => ouvinte(mensagem.valor));
    };
  } catch {
    canal = null;
  }
  return canal;
}

/**
 * Aplica um valor vindo do servidor (sincronização): grava no armazenamento
 * e notifica os componentes da mesma aba. NÃO registra auditoria — a origem
 * da mudança foi outra pessoa/dispositivo, auditada no ponto de origem.
 */
export function aplicarValorExterno(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Sem armazenamento, apenas notifica os ouvintes em memória.
  }
  comOrigemRemota(() => ouvintes.get(key)?.forEach((ouvinte) => ouvinte(value)));
}

function lerArmazenamento<T>(chave: string, fallback: T, validar: Validador<T>): T {
  try {
    const armazenado = localStorage.getItem(chave);
    if (!armazenado) return fallback;
    const analisado: unknown = JSON.parse(armazenado);
    return validar(analisado) ? analisado : fallback;
  } catch {
    return fallback;
  }
}

/** Conta itens quando a coleção é uma lista com ids. */
function contarIds(valor: unknown): string[] {
  if (!Array.isArray(valor)) return [];
  return valor
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => String(item.id ?? ''))
    .filter(Boolean);
}

/**
 * Monta a entrada de auditoria a partir da diferença entre os dois estados:
 * adição, remoção ou alteração de itens da coleção.
 */
function descreverMudanca(
  anterior: unknown,
  proximo: unknown,
  meta: EntradaAuditoria,
): EntradaAuditoria | null {
  const idsAnteriores = contarIds(anterior);
  const idsNovos = contarIds(proximo);

  if (Array.isArray(anterior) && Array.isArray(proximo)) {
    const conjuntoAnterior = new Set(idsAnteriores);
    const conjuntoNovo = new Set(idsNovos);
    const adicionados = idsNovos.filter((id) => !conjuntoAnterior.has(id)).length;
    const removidos = idsAnteriores.filter((id) => !conjuntoNovo.has(id)).length;
    if (adicionados > 0 || removidos > 0) {
      const partes: string[] = [];
      if (adicionados) partes.push(`${adicionados} adicionado(s)`);
      if (removidos) partes.push(`${removidos} removido(s)`);
      return {
        ...meta,
        descricao: `${meta.descricao}: ${partes.join(' e ')}.`,
        tipo: removidos && !adicionados ? 'exclusao' : 'criacao',
      };
    }
    if (JSON.stringify(anterior) !== JSON.stringify(proximo)) {
      return { ...meta, descricao: `${meta.descricao}: ${idsNovos.length} registro(s) atualizado(s).`, tipo: 'edicao' };
    }
    return null;
  }

  if (JSON.stringify(anterior) === JSON.stringify(proximo)) return null;
  return { ...meta, descricao: `${meta.descricao}.`, tipo: 'edicao' };
}

export function usePersistentState<T>(
  key: string,
  initialValue: T | (() => T),
  validate: Validador<T>,
  auditoria?: EntradaAuditoria | ((anterior: T, proximo: T) => EntradaAuditoria | null),
): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    const inicial = typeof initialValue === 'function' ? (initialValue as () => T)() : initialValue;
    return lerArmazenamento(key, inicial, validate);
  });
  const cacheRef = useRef<T>(value);
  const validadorRef = useRef(validate);
  validadorRef.current = validate;
  cacheRef.current = value;
  const auditoriaRef = useRef(auditoria);
  auditoriaRef.current = auditoria;

  useEffect(() => {
    const conj = ouvintes.get(key) ?? new Set<Ouvinte>();
    ouvintes.set(key, conj);
    const ouvinte: Ouvinte = (candidato: unknown) => {
      if (validadorRef.current(candidato)) setValue(candidato);
    };
    conj.add(ouvinte);
    obterCanal();

    const aoAlterarStorage = (evento: StorageEvent) => {
      if (evento.key !== key || evento.newValue == null) return;
      try {
        const analisado: unknown = JSON.parse(evento.newValue);
        if (validadorRef.current(analisado)) setValue(analisado);
      } catch {
        // Ignora alterações de outros formatos para manter a leitura intacta.
      }
    };
    window.addEventListener('storage', aoAlterarStorage);
    return () => {
      conj.delete(ouvinte);
      window.removeEventListener('storage', aoAlterarStorage);
    };
  }, [key]);

  const atualizar = useCallback<Dispatch<SetStateAction<T>>>((entrada) => {
    const anterior = cacheRef.current;
    const proximo = typeof entrada === 'function'
      ? (entrada as (valor: T) => T)(anterior)
      : entrada;
    if (JSON.stringify(anterior) === JSON.stringify(proximo)) return;
    if (guardaEscrita && !guardaEscrita(key)) {
      aoBloquearEscrita?.(key);
      return;
    }

    cacheRef.current = proximo;
    setValue(proximo);
    try {
      localStorage.setItem(key, JSON.stringify(proximo));
    } catch {
      // O workspace continua utilizavel sem armazenamento persistente.
    }

    // Auditoria automática para esta chave (quando configurada no audit-map).
    if (!aplicandoRemoto) {
      const definido = auditoriaRef.current ?? obterAuditoria(key);
      if (definido) {
        const entrada = typeof definido === 'function'
          ? definido(anterior, proximo)
          : descreverMudanca(anterior, proximo, definido);
        if (entrada) registrarAuditoria(entrada);
      }
    }

    ouvintes.get(key)?.forEach((ouvinte) => ouvinte(proximo));
    obterCanal()?.postMessage({ chave: key, valor: proximo });
    publicarAlteracao();
  }, [key]);

  return [value, atualizar];
}
