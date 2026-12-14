import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { ITSLogoMark } from '../components/its-logo';
import { filtrarPainel } from '../config/dados-acesso';
import type { Perfil } from '../config/access';
import type {
  AtencaoColaboradorRow, AtendenteIntegraRow, CargaHoraItem, CheckinDistribuicaoItem, ComposicaoEfetivoItem,
  CoordenacaoProducaoRow, DesempenhoKpi, FaturamentoIndicador, LancamentoDiarioRow, LocalEmbarqueMapa,
  MatrizColaboradoresRow, ProducaoMetaResumo, RankingBloqueioItem, RankingClienteItem, SerieMensal,
} from '../data/gestao-data';

/**
 * Dados do sistema que antes ficavam escritos no código.
 *
 * Agora moram no banco (tabelas `records` e `app_dados`) e chegam depois do
 * login, já recortados para o perfil. Nada disso vai dentro do JavaScript
 * do site em produção.
 *
 * No modo demo (apresentação, sem banco) os mesmos dados vêm do arquivo
 * `db/dados/semente.json`, e o recorte por perfil é o mesmo do servidor.
 * Esse arquivo só entra no build quando `VITE_AUTH_MODE=demo`.
 */

export interface Painel {
  LOCAIS_MAPA: LocalEmbarqueMapa[];
  COLABORADORES_ATENCAO: AtencaoColaboradorRow[];
  CHECKIN_DISTRIBUICAO: CheckinDistribuicaoItem[];
  DESEMPENHO_KPIS: DesempenhoKpi[];
  INDICES_DESEMPENHO: {
    proatividade: number; regularidadeCheckin: number; confiabilidade: number;
    intervaloMedioCargas: string; lancamentosRapidos: number;
  };
  RANKING_BLOQUEIOS: RankingBloqueioItem[];
  SERIE_BLOQUEIOS_DIA: number[];
  SERIE_CONFIABILIDADE: number[];
  SERIE_PROATIVIDADE: number[];
  SERIE_REGULARIDADE: number[];
  ATENDENTES_INTEGRA: AtendenteIntegraRow[];
  CARGAS_POR_COORDENACAO: RankingClienteItem[];
  CARGAS_POR_HORA: CargaHoraItem[];
  CARGAS_POR_SUPERVISAO: RankingClienteItem[];
  INTEGRA_RESUMO: {
    tonsClassificadas: number; totalCargas: number; locaisEmbarque: number; manifestado: number;
    pendente: number; semDocumento: number; comDocumento: number; comDocSemAtendente: number;
    classDocEnviado: string; envioTroca: string; vinculoAtendente: string; vinculoAtendenteTroca: string;
    tempoTroca: string;
  };
  CONTAS_RESUMO: { totalContas: number; valorTotal: number };
  FATURAMENTO_INDICADORES: FaturamentoIndicador[];
  ORDEM_SERVICO_RESUMO: { totalAbertas: number; mediaPorDia: number };
  RANKING_PRODUCAO: RankingClienteItem[];
  SERIE_ANUAL: SerieMensal[];
  CARGOS_MATRIZ: string[];
  COMPOSICAO_EFETIVO: ComposicaoEfetivoItem[];
  COORDENACOES_PRODUCAO: CoordenacaoProducaoRow[];
  LANCAMENTOS_DIARIOS: LancamentoDiarioRow[];
  MATRIZ_COLABORADORES: MatrizColaboradoresRow[];
  PRODUCAO_META: ProducaoMetaResumo;
  TOTAL_LANCAMENTOS: number;
}

/** Listas de apoio (tipos e categorias) da tela de cadastros financeiros. */
export interface Auxiliares {
  expense_categories: Record<string, unknown>[];
  cash_doc_types: Record<string, unknown>[];
  cash_expense_types: Record<string, unknown>[];
}

const PAINEL_VAZIO: Painel = {
  LOCAIS_MAPA: [], COLABORADORES_ATENCAO: [], CHECKIN_DISTRIBUICAO: [], DESEMPENHO_KPIS: [],
  INDICES_DESEMPENHO: { proatividade: 0, regularidadeCheckin: 0, confiabilidade: 0, intervaloMedioCargas: '', lancamentosRapidos: 0 },
  RANKING_BLOQUEIOS: [], SERIE_BLOQUEIOS_DIA: [], SERIE_CONFIABILIDADE: [], SERIE_PROATIVIDADE: [], SERIE_REGULARIDADE: [],
  ATENDENTES_INTEGRA: [], CARGAS_POR_COORDENACAO: [], CARGAS_POR_HORA: [], CARGAS_POR_SUPERVISAO: [],
  INTEGRA_RESUMO: {
    tonsClassificadas: 0, totalCargas: 0, locaisEmbarque: 0, manifestado: 0, pendente: 0, semDocumento: 0,
    comDocumento: 0, comDocSemAtendente: 0, classDocEnviado: '', envioTroca: '', vinculoAtendente: '',
    vinculoAtendenteTroca: '', tempoTroca: '',
  },
  CONTAS_RESUMO: { totalContas: 0, valorTotal: 0 },
  FATURAMENTO_INDICADORES: [], ORDEM_SERVICO_RESUMO: { totalAbertas: 0, mediaPorDia: 0 },
  RANKING_PRODUCAO: [], SERIE_ANUAL: [],
  CARGOS_MATRIZ: [], COMPOSICAO_EFETIVO: [], COORDENACOES_PRODUCAO: [], LANCAMENTOS_DIARIOS: [], MATRIZ_COLABORADORES: [],
  PRODUCAO_META: {
    realizado: 0, meta: 0, faltam: 0, percentualMeta: 0, projecaoFechamento: 0, percentualProjecao: 0,
    mediaClassificador: 0, mediaFte: 0, media7Dias: 0, status: 'Em andamento',
  },
  TOTAL_LANCAMENTOS: 0,
};

const AUXILIARES_VAZIAS: Auxiliares = { expense_categories: [], cash_doc_types: [], cash_expense_types: [] };

interface Dados {
  painel: Painel;
  auxiliares: Auxiliares;
  /** Registros iniciais por entidade (só no modo demo; no servidor vêm pela sincronização). */
  colecoes: Record<string, unknown[]>;
}

/** Completa o que vier faltando com o vazio, para as telas nunca quebrarem. */
function completar(painel: Partial<Painel> | undefined, auxiliares: Partial<Auxiliares> | undefined, colecoes?: Record<string, unknown[]>): Dados {
  return {
    painel: { ...PAINEL_VAZIO, ...(painel ?? {}) },
    auxiliares: { ...AUXILIARES_VAZIAS, ...(auxiliares ?? {}) },
    colecoes: colecoes ?? {},
  };
}

async function carregarDemo(perfil: Perfil, empresa: string | null): Promise<Dados> {
  if (__DEMO__) {
    const semente = (await import('../../db/dados/semente.json')).default as {
      painel: Record<string, unknown>; auxiliares: Auxiliares; colecoes: Record<string, unknown[]>;
    };
    return completar(filtrarPainel(semente.painel, perfil, empresa) as Partial<Painel>, semente.auxiliares, semente.colecoes);
  }
  return completar(undefined, undefined);
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

async function carregarServidor(): Promise<Dados> {
  const resposta = await fetch(`${API_BASE}/api/dados`, { credentials: 'same-origin', headers: { Accept: 'application/json' } });
  if (!resposta.ok) throw new Error(`dados ${resposta.status}`);
  const corpo = await resposta.json();
  return completar(corpo?.painel, corpo?.auxiliares);
}

/* ------------------------------------------------------------------ */

let atual: Dados = completar(undefined, undefined);

/** Registros iniciais de uma entidade, para o primeiro valor das coleções. */
export function colecaoInicial<T>(entidade: string): T[] {
  return (atual.colecoes[entidade] ?? []) as T[];
}

const ContextoDados = createContext<Dados>(atual);

export function usePainel(): Painel {
  return useContext(ContextoDados).painel;
}

export function useAuxiliares(): Auxiliares {
  return useContext(ContextoDados).auxiliares;
}

interface DadosProviderProps {
  perfil: Perfil;
  empresa: string | null;
  demo: boolean;
  children: ReactNode;
}

/**
 * Carrega os dados antes de montar o sistema. Sem banco disponível, o
 * sistema abre com os painéis vazios e avisa, em vez de travar.
 */
export function DadosProvider({ perfil, empresa, demo, children }: DadosProviderProps) {
  const [dados, setDados] = useState<Dados | null>(null);
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    let ativo = true;
    let timer: number | undefined;
    let vazioAplicado = false;
    const tentar = async () => {
      try {
        const resultado = demo ? await carregarDemo(perfil, empresa) : await carregarServidor();
        if (!ativo) return;
        atual = resultado;
        setDados(resultado);
        setFalhou(false);
        if (timer) window.clearInterval(timer);
      } catch {
        if (!ativo) return;
        if (!vazioAplicado) {
          atual = completar(undefined, undefined);
          vazioAplicado = true;
          setDados(atual);
        }
        setFalhou(false);
      }
    };
    void tentar();
    timer = window.setInterval(() => { void tentar(); }, 5000);
    return () => { ativo = false; if (timer) window.clearInterval(timer); };
  }, [perfil, empresa, demo]);

  if (!dados) return <div className="auth-splash" role="status" aria-label="Carregando dados"><ITSLogoMark /></div>;
  return <ContextoDados.Provider value={dados}>
    {falhou && <div className="dados-aviso" role="alert">Não foi possível carregar os painéis agora. Recarregue a página em instantes.</div>}
    {children}
  </ContextoDados.Provider>;
}
