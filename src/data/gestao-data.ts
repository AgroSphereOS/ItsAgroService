/* -------------------------------------------------------------
 * GESTÃO — Cockpit, Dashboards, Desempenho, Mapa e Integra
 * Números espelhados das telas operacionais da IT'S AgroService.
 * ------------------------------------------------------------- */

export interface ProducaoMetaResumo {
  realizado: number;
  meta: number;
  faltam: number;
  percentualMeta: number;
  projecaoFechamento: number;
  percentualProjecao: number;
  mediaClassificador: number;
  mediaFte: number;
  media7Dias: number;
  status: 'Em andamento' | 'Concluído' | 'Atrasado';
}

export interface ComposicaoEfetivoItem {
  rotulo: string;
  quantidade: number;
  percentual: number;
  cor: string;
}

export interface CoordenacaoProducaoRow {
  id: string;
  coordenacao: string;
  fte: number;
  adm: number;
  percentualAdm: number;
  ociosos: number;
  percentualOciosos: number;
  meta: number;
  producaoDia: number;
  percentualMeta: number;
  percentualVolume: number;
  nhe: number;
}

export interface LancamentoDiarioRow {
  id: string;
  nome: string;
  funcao: string;
  situacao: 'Ativo' | 'Férias' | 'Afastado';
  contrato: 'Efetivo' | 'Intermitente' | 'Diarista';
  coordenacao: string;
  supervisao: string;
  data: string;
  tons: number;
  nhe: number;
}

export interface MatrizColaboradoresRow {
  id: string;
  coordenacao: string;
  valores: Record<string, number>;
  total: number;
}

export interface SerieMensal {
  mes: string;
  producao: number;
  faturamento: number;
}

export interface RankingClienteItem {
  cliente: string;
  volume: number;
}

export interface FaturamentoIndicador {
  rotulo: string;
  valor: number;
  formato: 'moeda' | 'toneladas';
  tom: 'positivo' | 'alerta' | 'critico';
}

export interface DesempenhoKpi {
  id: string;
  rotulo: string;
  valor: number;
  percentual: number;
  tom: 'positivo' | 'alerta' | 'critico' | 'info' | 'neutro';
}

export interface AtencaoColaboradorRow {
  id: string;
  funcionario: string;
  problema: string;
  tempo: string;
  coordenacao: string;
  supervisao: string;
  os: string;
  severidade: 'critico' | 'alerta' | 'info';
}

export interface CheckinDistribuicaoItem {
  rotulo: string;
  quantidade: number;
  cor: string;
}

export interface RankingBloqueioItem {
  posicao: number;
  colaborador: string;
  coordenacao: string;
  bloqueios: number;
}

export interface LocalEmbarqueMapa {
  id: string;
  cidade: string;
  uf: string;
  lat: number;
  lon: number;
  os: string;
  cliente: string;
  embarcadoHoje: number;
  checkin: boolean;
  status: 'Em dia' | 'Sem check-in' | 'Com alerta' | 'Sem movimento';
}

export interface CargaHoraItem {
  hora: string;
  cargas: number;
}

export interface AtendenteIntegraRow {
  id: string;
  atendente: string;
  classDocEnviado: string;
  envioTroca: string;
  vinculoAtendente: string;
  vinculoAtendenteTroca: string;
  tempoTroca: string;
  locaisServico: number;
  cargas: number;
}

/* ----------------------------- COCKPIT ----------------------------- */

/* --------------------------- DASHBOARDS --------------------------- */

/* -------------------------- DESEMPENHO --------------------------- */

/* ----------------------- MAPA DE EMBARQUE ------------------------ */

/* ----------------------------- INTEGRA ---------------------------- */

/* ----------------------------- HELPERS ---------------------------- */

export function formatTon(value: number, digits = 2): string {
  return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
}

export function formatMoeda(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

export function formatCompacto(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace('.', ',')}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}k`;
  return String(value);
}

export function formatPercent(value: number, digits = 1): string {
  return `${new Intl.NumberFormat('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)}%`;
}
