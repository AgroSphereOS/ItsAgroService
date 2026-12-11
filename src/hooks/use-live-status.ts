import { useEffect, useRef, useState } from 'react';

/**
 * Camada de tempo real do workspace.
 *
 * Uma única telemetria compartilhada entre componentes, abas e pestañas:
 * o relógio atualiza em conjunto e cada alteração de dado publica um carimbo
 * de sincronização, permitindo mostrar sempre a atualização mais recente.
 */

const RELOGIO_CANAL = 'agrosphere.relogio';
const DADOS_CANAL = 'agrosphere.dados';

let canalDados: BroadcastChannel | null = null;

function canal(): BroadcastChannel | null {
  if (canalDados) return canalDados;
  if (typeof BroadcastChannel === 'undefined') return null;
  try {
    canalDados = new BroadcastChannel(DADOS_CANAL);
    canalDados.onmessage = () => {
      // Uma atualização de outra aba torna o dado local obsoleto imediatamente.
      registrarSincronizacao();
    };
    return canalDados;
  } catch {
    return null;
  }
}

export function publicarAlteracao() {
  registrarSincronizacao();
  canal()?.postMessage({ evento: 'alteracao', carimbo: Date.now() });
}

/* --------------------------- relógio --------------------------- */

type OuvinteRelogio = (carimbo: number) => void;
const ouvintesRelogio = new Set<OuvinteRelogio>();
let ultimoCarimpo = Date.now();
let intervaloRelogio: number | null = null;

function publicarRelogio(carimpo: number) {
  ultimoCarimpo = carimpo;
  ouvintesRelogio.forEach((ouvinte) => ouvinte(carimpo));
}

function iniciarRelogio() {
  if (intervaloRelogio !== null) return;
  if (typeof window === 'undefined') return;
  const preferenciaReduzida = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const passo = preferenciaReduzida ? 1000 : 250;
  intervaloRelogio = window.setInterval(() => publicarRelogio(Date.now()), passo);
  // O relógio atualiza instantaneamente quando a aba volta a ficar visível.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) publicarRelogio(Date.now());
  });
  canal()?.addEventListener('message', () => publicarRelogio(Date.now()));
  window.addEventListener('storage', () => publicarRelogio(Date.now()));
}

/** Relógio compartilhado em milissegundos. Atualiza enquanto a aba estiver ativa. */
export function useNow(intervalMs = 250): number {
  const [agora, setAgora] = useState<number>(() => ultimoCarimpo);
  const passoRef = useRef(intervalMs);
  passoRef.current = intervalMs;

  useEffect(() => {
    iniciarRelogio();
    const ouvinte: OuvinteRelogio = () => {
      const agoraMs = Date.now();
      const delta = agoraMs - ultimoCarimpo;
      if (delta >= passoRef.current) setAgora(agoraMs);
    };
    ouvintesRelogio.add(ouvinte);
    publicarRelogio(Date.now());
    return () => { ouvintesRelogio.delete(ouvinte); };
  }, []);

  return agora;
}

/* ----------------------- sincronização ------------------------ */

const ouvintesSinc = new Set<(carimpo: number) => void>();

function registrarSincronizacao() {
  const carimpo = Date.now();
  ouvintesSinc.forEach((ouvinte) => ouvinte(carimpo));
}

/** Momento da última alteração registrada no workspace. */
export function useUltimaSincronizacao(): number {
  const [carimpo, setCarimpo] = useState(() => Date.now());
  useEffect(() => {
    const ouvinte = (novo: number) => setCarimpo(novo);
    ouvintesSinc.add(ouvinte);
    return () => { ouvintesSinc.delete(ouvinte); };
  }, []);
  return carimpo;
}

export function usoRealtime(intervalMs = 1000) {
  const agora = useNow(intervalMs);
  const sincronizadoEm = useUltimaSincronizacao();
  return { agora, sincronizadoEm, contexto: contextoTempo(agora, sincronizadoEm) };
}

export function contextoTempo(agora: number, carimpo: number): string {
  const segundos = Math.max(0, Math.floor((agora - carimpo) / 1000));
  if (segundos < 5) return 'agora mesmo';
  if (segundos < 60) return `h\u00e1 ${segundos}s`;
  const minutos = Math.floor(segundos / 60);
  if (minutos < 60) return `h\u00e1 ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  return `h\u00e1 ${horas} h`;
}

/* -------------------- persistência reativa --------------------- */

const cacheEstado = new Map<string, unknown>();
const ouvintesEstado = new Map<string, Set<() => void>>();
let canalEstado: BroadcastChannel | null = null;

function obterCanalEstado(): BroadcastChannel | null {
  if (canalEstado) return canalEstado;
  if (typeof BroadcastChannel === 'undefined') return null;
  try {
    canalEstado = new BroadcastChannel(RELOGIO_CANAL);
    return canalEstado;
  } catch {
    return null;
  }
}

export function publicarEstado<T>(chave: string, valor: T) {
  cacheEstado.set(chave, valor);
  ouvintesEstado.get(chave)?.forEach((ouvinte) => ouvinte());
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    // O workspace continua utilizável sem armazenamento persistente.
  }
  obterCanalEstado()?.postMessage({ chave, valor });
  publicarAlteracao();
}
