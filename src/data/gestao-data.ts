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

export const PRODUCAO_META: ProducaoMetaResumo = {
  realizado: 1923.6,
  meta: 34838.71,
  faltam: 32915.11,
  percentualMeta: 5.5,
  projecaoFechamento: 21719.78,
  percentualProjecao: 62.3,
  mediaClassificador: 18.5,
  mediaFte: 10.69,
  media7Dias: 35583.22,
  status: 'Em andamento',
};

export const EFETIVO_TOTAL = 180;
export const EFETIVO_CLASSIFICADORES = 104;
export const EFETIVO_OUTROS = 76;

export const COMPOSICAO_EFETIVO: ComposicaoEfetivoItem[] = [
  { rotulo: 'Classificador Efetivo', quantidade: 0, percentual: 0, cor: 'var(--accent)' },
  { rotulo: 'Classificador Safrista', quantidade: 104, percentual: 57.8, cor: '#b6e77e' },
  { rotulo: 'Supervisor / Suporte', quantidade: 59, percentual: 32.8, cor: '#5fb0e5' },
  { rotulo: 'Administrativo', quantidade: 12, percentual: 6.7, cor: '#a78bda' },
  { rotulo: 'Coordenador / Gerência', quantidade: 5, percentual: 2.8, cor: '#e9ba69' },
];

export const COORDENACOES_PRODUCAO: CoordenacaoProducaoRow[] = [
  { id: 'cp1', coordenacao: 'FOB MT1', fte: 47, adm: 6.45, percentualAdm: 53.7, ociosos: 0, percentualOciosos: 0, meta: 10344.79, producaoDia: 1033.63, percentualMeta: 10.0, percentualVolume: 53.7, nhe: 0 },
  { id: 'cp2', coordenacao: 'FOB MT2', fte: 26, adm: 0.91, percentualAdm: 7.6, ociosos: 0, percentualOciosos: 0, meta: 5208.83, producaoDia: 146.24, percentualMeta: 2.8, percentualVolume: 7.6, nhe: 0 },
  { id: 'cp3', coordenacao: 'FOB MS', fte: 23, adm: 1.15, percentualAdm: 9.5, ociosos: 0, percentualOciosos: 0, meta: 4673.32, producaoDia: 183.62, percentualMeta: 3.9, percentualVolume: 9.5, nhe: 0 },
  { id: 'cp4', coordenacao: 'FOB PR SUL', fte: 17, adm: 1.46, percentualAdm: 12.2, ociosos: 0, percentualOciosos: 0, meta: 3573.82, producaoDia: 234.8, percentualMeta: 6.6, percentualVolume: 12.2, nhe: 0 },
  { id: 'cp5', coordenacao: 'FOB PR NORTE', fte: 16, adm: 0.25, percentualAdm: 2.1, ociosos: 0, percentualOciosos: 0, meta: 3145.02, producaoDia: 39.96, percentualMeta: 1.3, percentualVolume: 2.1, nhe: 0 },
  { id: 'cp6', coordenacao: 'FOB MT3', fte: 15, adm: 0, percentualAdm: 0, ociosos: 0, percentualOciosos: 0, meta: 0, producaoDia: 0, percentualMeta: 0, percentualVolume: 0, nhe: 0 },
  { id: 'cp7', coordenacao: 'FOB MGO', fte: 8, adm: 1.78, percentualAdm: 14.8, ociosos: 0, percentualOciosos: 0, meta: 1892.92, producaoDia: 285.35, percentualMeta: 15.1, percentualVolume: 14.8, nhe: 0 },
  { id: 'cp8', coordenacao: 'FOB RS', fte: 7, adm: 0, percentualAdm: 0, ociosos: 0, percentualOciosos: 0, meta: 0, producaoDia: 0, percentualMeta: 0, percentualVolume: 0, nhe: 0 },
  { id: 'cp9', coordenacao: 'CM', fte: 6, adm: 0, percentualAdm: 0, ociosos: 0, percentualOciosos: 0, meta: 0, producaoDia: 0, percentualMeta: 0, percentualVolume: 0, nhe: 0 },
  { id: 'cp10', coordenacao: 'TROCA DE NOTAS', fte: 3, adm: 0, percentualAdm: 0, ociosos: 0, percentualOciosos: 0, meta: 0, producaoDia: 0, percentualMeta: 0, percentualVolume: 0, nhe: 0 },
];

export const LANCAMENTOS_DIARIOS: LancamentoDiarioRow[] = [
  { id: 'ld1', nome: 'SHARON FERREIRA DE FREITAS', funcao: 'ASSISTENTE ADMINISTRATIVO', situacao: 'Ativo', contrato: 'Efetivo', coordenacao: 'MATRIZ', supervisao: 'MATRIZ', data: '07/10/2026', tons: 0, nhe: 0 },
  { id: 'ld2', nome: 'WELLINGTON DONISETE DE SOUSA', funcao: 'DIRETOR OPERACIONAL', situacao: 'Ativo', contrato: 'Efetivo', coordenacao: 'MATRIZ', supervisao: 'MATRIZ', data: '07/10/2026', tons: 0, nhe: 0 },
  { id: 'ld3', nome: 'MARCELO GALLO', funcao: 'GERENTE OPERACIONAL', situacao: 'Ativo', contrato: 'Efetivo', coordenacao: 'FOB PR NORTE', supervisao: 'PONTA GROSSA PR', data: '07/10/2026', tons: 0, nhe: 0 },
  { id: 'ld4', nome: 'JOAO PEDRO PEREIRA BOTELHO', funcao: 'ASSISTENTE ADMINISTRATIVO', situacao: 'Ativo', contrato: 'Efetivo', coordenacao: 'FOB MT1', supervisao: 'SORRISO MT', data: '07/10/2026', tons: 0, nhe: 0 },
  { id: 'ld5', nome: 'MATHEUS FELIPE VITAL DA SILVA', funcao: 'SUPERVISOR(A) OPERACIONAL', situacao: 'Ativo', contrato: 'Efetivo', coordenacao: 'FOB MGO', supervisao: 'RIO VERDE GO', data: '07/10/2026', tons: 0, nhe: 0 },
  { id: 'ld6', nome: 'SAVIO PEREIRA DE OLIVEIRA', funcao: 'CLASSIFICADOR I', situacao: 'Ativo', contrato: 'Efetivo', coordenacao: 'FOB MGO', supervisao: 'RIO VERDE GO', data: '07/10/2026', tons: 197.99, nhe: 0 },
  { id: 'ld7', nome: 'LILIANE DE SOUZA PAULA', funcao: 'CLASSIFICADOR I', situacao: 'Ativo', contrato: 'Efetivo', coordenacao: 'FOB MT2', supervisao: 'NOVA MUTUM MT', data: '07/10/2026', tons: 0, nhe: 0 },
  { id: 'ld8', nome: 'EDER ANTONIO DOS SANTOS CALVI', funcao: 'CLASSIFICADOR I', situacao: 'Ativo', contrato: 'Intermitente', coordenacao: 'FOB PR SUL', supervisao: 'CASCAVEL PR', data: '07/10/2026', tons: 38.58, nhe: 0 },
  { id: 'ld9', nome: 'PATRIK CARLOS FRISSO', funcao: 'SUPERVISOR(A) OPERACIONAL', situacao: 'Ativo', contrato: 'Efetivo', coordenacao: 'FOB PR SUL', supervisao: 'CASCAVEL PR', data: '07/10/2026', tons: 0, nhe: 0 },
  { id: 'ld10', nome: 'ED CARLOS GERONIMO DE SOUZA', funcao: 'GERENTE COMERCIAL', situacao: 'Ativo', contrato: 'Efetivo', coordenacao: 'COMERCIAL', supervisao: 'COMERCIAL MT', data: '07/10/2026', tons: 0, nhe: 0 },
  { id: 'ld11', nome: 'GUILHERME DOS SANTOS OLIVEIRA', funcao: 'CLASSIFICADOR I', situacao: 'Ativo', contrato: 'Efetivo', coordenacao: 'FOB RS', supervisao: 'PASSO FUNDO RS', data: '07/10/2026', tons: 0, nhe: 0 },
  { id: 'ld12', nome: 'BRENDA MARIANO ESPINDOLA', funcao: 'ASSISTENTE ADMINISTRATIVO', situacao: 'Ativo', contrato: 'Efetivo', coordenacao: 'MATRIZ', supervisao: 'MATRIZ', data: '07/10/2026', tons: 0, nhe: 0 },
  { id: 'ld13', nome: 'ADALBERTO MORAIS DA SILVA', funcao: 'CLASSIFICADOR I', situacao: 'Ativo', contrato: 'Diarista', coordenacao: 'FOB MT1', supervisao: 'SINOP MT', data: '07/10/2026', tons: 412.35, nhe: 0 },
  { id: 'ld14', nome: 'AGENOR JUNIOR COMEL', funcao: 'COORDENADOR OPERACIONAL', situacao: 'Ativo', contrato: 'Intermitente', coordenacao: 'FOB MT2', supervisao: 'NOVA MUTUM MT', data: '07/10/2026', tons: 107.66, nhe: 0 },
  { id: 'ld15', nome: 'ALAILSON SANTOS DA SILVA', funcao: 'CLASSIFICADOR I', situacao: 'Ativo', contrato: 'Efetivo', coordenacao: 'FOB MT1', supervisao: 'SORRISO MT', data: '07/10/2026', tons: 621.28, nhe: 0 },
];

export const TOTAL_LANCAMENTOS = 180;

export const CARGOS_MATRIZ = [
  'ASSISTENTE ADMINISTRATIVO', 'DIRETOR OPERACIONAL', 'GERENTE OPERACIONAL',
  'SUPERVISOR(A) OPERACIONAL', 'CLASSIFICADOR I', 'GERENTE COMERCIAL', 'CEO', 'AUDITOR',
];

export const MATRIZ_COLABORADORES: MatrizColaboradoresRow[] = [
  { id: 'mc1', coordenacao: 'MATRIZ', valores: { 'ASSISTENTE ADMINISTRATIVO': 8, 'DIRETOR OPERACIONAL': 1, 'SUPERVISOR(A) OPERACIONAL': 1, 'CEO': 1 }, total: 11 },
  { id: 'mc2', coordenacao: 'FOB PR NORTE', valores: { 'GERENTE OPERACIONAL': 1, 'SUPERVISOR(A) OPERACIONAL': 1, 'CLASSIFICADOR I': 14 }, total: 16 },
  { id: 'mc3', coordenacao: 'FOB MT1', valores: { 'ASSISTENTE ADMINISTRATIVO': 1, 'SUPERVISOR(A) OPERACIONAL': 4, 'CLASSIFICADOR I': 42 }, total: 47 },
  { id: 'mc4', coordenacao: 'FOB MGO', valores: { 'GERENTE OPERACIONAL': 1, 'SUPERVISOR(A) OPERACIONAL': 1, 'CLASSIFICADOR I': 6 }, total: 8 },
  { id: 'mc5', coordenacao: 'FOB MT2', valores: { 'SUPERVISOR(A) OPERACIONAL': 3, 'CLASSIFICADOR I': 22, 'AUDITOR': 1 }, total: 26 },
  { id: 'mc6', coordenacao: 'FOB PR SUL', valores: { 'GERENTE OPERACIONAL': 1, 'SUPERVISOR(A) OPERACIONAL': 3, 'CLASSIFICADOR I': 13 }, total: 17 },
  { id: 'mc7', coordenacao: 'COMERCIAL', valores: { 'GERENTE COMERCIAL': 1 }, total: 1 },
  { id: 'mc8', coordenacao: 'FOB RS', valores: { 'CLASSIFICADOR I': 7 }, total: 7 },
  { id: 'mc9', coordenacao: 'FOB MS', valores: { 'SUPERVISOR(A) OPERACIONAL': 2, 'CLASSIFICADOR I': 21 }, total: 23 },
  { id: 'mc10', coordenacao: 'FOB MT3', valores: { 'SUPERVISOR(A) OPERACIONAL': 3, 'CLASSIFICADOR I': 12 }, total: 15 },
  { id: 'mc11', coordenacao: 'CM', valores: { 'CLASSIFICADOR I': 6 }, total: 6 },
];

/* --------------------------- DASHBOARDS --------------------------- */

export const SERIE_ANUAL: SerieMensal[] = [
  { mes: 'JAN', producao: 712000, faturamento: 68000 },
  { mes: 'FEV', producao: 905000, faturamento: 91000 },
  { mes: 'MAR', producao: 1045000, faturamento: 143000 },
  { mes: 'ABR', producao: 1012000, faturamento: 121000 },
  { mes: 'MAI', producao: 1183000, faturamento: 97000 },
  { mes: 'JUN', producao: 1455000, faturamento: 88000 },
  { mes: 'JUL', producao: 1492000, faturamento: 76000 },
  { mes: 'AGO', producao: 1327000, faturamento: 71000 },
  { mes: 'SET', producao: 1138000, faturamento: 64000 },
  { mes: 'OUT', producao: 322000, faturamento: 52000 },
  { mes: 'NOV', producao: 96000, faturamento: 44000 },
  { mes: 'DEZ', producao: 388000, faturamento: 196000 },
];

export const FATURAMENTO_INDICADORES: FaturamentoIndicador[] = [
  { rotulo: 'Atraso de Aprovação', valor: 1143764.31, formato: 'moeda', tom: 'critico' },
  { rotulo: 'Atraso de Nota Fiscal', valor: 51897.65, formato: 'moeda', tom: 'critico' },
  { rotulo: 'N.F. Não Recebidas', valor: 2488205.24, formato: 'moeda', tom: 'positivo' },
  { rotulo: 'Faturas Sem N.F.', valor: 1764216.77, formato: 'moeda', tom: 'critico' },
  { rotulo: 'Tons Fin. e Não Faturadas', valor: 68550, formato: 'toneladas', tom: 'alerta' },
  { rotulo: 'Tons em Andamento', valor: 553623.29, formato: 'toneladas', tom: 'positivo' },
];

export const RANKING_PRODUCAO: RankingClienteItem[] = [
  { cliente: 'BUNGE ALIMENTOS S/A', volume: 2251400 },
  { cliente: 'CARGILL AGRÍCOLA S/A', volume: 2048900 },
  { cliente: 'INPASA AGROINDUSTRIAL', volume: 1621300 },
  { cliente: 'ADM DO BRASIL', volume: 998700 },
  { cliente: 'C.VALE', volume: 402100 },
  { cliente: 'COOAVIL COOPERATIVA', volume: 378500 },
  { cliente: 'SIPAL', volume: 301200 },
  { cliente: 'CUTRALE RONDONÓPOLIS', volume: 288400 },
  { cliente: 'BRF S.A.', volume: 251900 },
  { cliente: 'CAVALCA TRADING & LOG.', volume: 189600 },
];

export const ORDEM_SERVICO_RESUMO = { totalAbertas: 688, mediaPorDia: 25.48 };
export const CONTAS_RESUMO = { totalContas: 4, valorTotal: 49608.39 };

/* -------------------------- DESEMPENHO --------------------------- */

export const DESEMPENHO_KPIS: DesempenhoKpi[] = [
  { id: 'dk1', rotulo: 'Em dia', valor: 142, percentual: 78.9, tom: 'positivo' },
  { id: 'dk2', rotulo: 'Próximos do bloqueio', valor: 17, percentual: 9.4, tom: 'alerta' },
  { id: 'dk3', rotulo: 'Informativo vencido', valor: 9, percentual: 5.0, tom: 'critico' },
  { id: 'dk4', rotulo: 'Bloqueados', valor: 4, percentual: 2.2, tom: 'critico' },
  { id: 'dk5', rotulo: 'Sem check-in', valor: 8, percentual: 4.4, tom: 'info' },
  { id: 'dk6', rotulo: 'Checkout realizado', valor: 131, percentual: 72.8, tom: 'neutro' },
];

export const COLABORADORES_ATENCAO: AtencaoColaboradorRow[] = [
  { id: 'ca1', funcionario: 'ADELAR BERTON DE DEUS', problema: 'Informativo vencido', tempo: '2d 04h', coordenacao: 'FOB PR NORTE', supervisao: 'LONDRINA PR', os: '10842', severidade: 'critico' },
  { id: 'ca2', funcionario: 'AELSON BASSAO SILVA', problema: 'Sem check-in na carga', tempo: '06h 12m', coordenacao: 'FOB MT2', supervisao: 'NOVA MUTUM MT', os: '10877', severidade: 'alerta' },
  { id: 'ca3', funcionario: 'ADEMIR PEREIRA DE ALMEIDA', problema: 'Próximo do bloqueio', tempo: '18h 40m', coordenacao: 'FOB MT2', supervisao: 'NOVA MUTUM MT', os: '10881', severidade: 'alerta' },
  { id: 'ca4', funcionario: 'AGUINEL HENRIQUE DE MEIRA', problema: 'Bloqueado por documentação', tempo: '1d 02h', coordenacao: 'FOB MT1', supervisao: 'SINOP MT', os: '10866', severidade: 'critico' },
  { id: 'ca5', funcionario: 'ALCIONE CORAZZA', problema: 'Intervalo entre cargas acima do limite', tempo: '04h 55m', coordenacao: 'FOB PR SUL', supervisao: 'CASCAVEL PR', os: '10890', severidade: 'info' },
];

export const CHECKIN_DISTRIBUICAO: CheckinDistribuicaoItem[] = [
  { rotulo: 'No horário', quantidade: 118, cor: 'var(--accent)' },
  { rotulo: 'Atrasados', quantidade: 31, cor: '#5fb0e5' },
  { rotulo: 'Muito atrasados', quantidade: 14, cor: '#e9ba69' },
  { rotulo: 'Sem check-in', quantidade: 8, cor: '#ee827b' },
];

export const RANKING_BLOQUEIOS: RankingBloqueioItem[] = [
  { posicao: 1, colaborador: 'ADALBERTO MORAIS DA SILVA', coordenacao: 'FOB MT1', bloqueios: 7 },
  { posicao: 2, colaborador: 'AGUINEL HENRIQUE DE MEIRA', coordenacao: 'FOB MT1', bloqueios: 5 },
  { posicao: 3, colaborador: 'ADELAR BERTON DE DEUS', coordenacao: 'FOB PR NORTE', bloqueios: 4 },
  { posicao: 4, colaborador: 'LILIANE DE SOUZA PAULA', coordenacao: 'FOB MT2', bloqueios: 3 },
  { posicao: 5, colaborador: 'GUILHERME DOS SANTOS OLIVEIRA', coordenacao: 'FOB RS', bloqueios: 2 },
];

export const SERIE_PROATIVIDADE = [62, 68, 71, 69, 74, 78, 81, 77, 83, 86, 84, 88];
export const SERIE_REGULARIDADE = [70, 72, 75, 73, 79, 82, 80, 85, 83, 87, 89, 91];
export const SERIE_CONFIABILIDADE = [58, 63, 67, 72, 70, 76, 79, 82, 80, 85, 88, 90];
export const SERIE_BLOQUEIOS_DIA = [12, 9, 14, 7, 11, 5, 8, 6, 4, 7, 3, 4];

export const INDICES_DESEMPENHO = {
  proatividade: 88.4,
  regularidadeCheckin: 91.2,
  confiabilidade: 90.1,
  intervaloMedioCargas: '2h 14m',
  lancamentosRapidos: 76.3,
};

/* ----------------------- MAPA DE EMBARQUE ------------------------ */

export const MAPA_RESUMO = {
  locaisEmbarque: 200,
  ordensServico: 243,
  embarcado: 4469.01,
  nhe: 0,
  semMovimento: 12,
  semCheckin: 205,
  comPne: 0,
  comAlerta: 6,
};

export const LOCAIS_MAPA: LocalEmbarqueMapa[] = [
  { id: 'lm1', cidade: 'Sorriso', uf: 'MT', lat: -12.54, lon: -55.71, os: '10901', cliente: 'CHS AGRONEGOCIO - INDUSTRIA E COMERCIO LTDA', embarcadoHoje: 0, checkin: false, status: 'Sem check-in' },
  { id: 'lm2', cidade: 'Sinop', uf: 'MT', lat: -11.86, lon: -55.50, os: '10899', cliente: 'BRF S.A.', embarcadoHoje: 0, checkin: false, status: 'Sem check-in' },
  { id: 'lm3', cidade: 'Sidrolândia', uf: 'MS', lat: -20.93, lon: -54.96, os: '10895', cliente: 'INPASA AGROINDUSTRIAL S/A - SIDROLANDIA', embarcadoHoje: 0, checkin: false, status: 'Sem check-in' },
  { id: 'lm4', cidade: 'Nova Mutum', uf: 'MT', lat: -13.83, lon: -56.08, os: '10891', cliente: 'BUNGE ALIMENTOS S/A - MT', embarcadoHoje: 612.4, checkin: true, status: 'Em dia' },
  { id: 'lm5', cidade: 'Lucas do Rio Verde', uf: 'MT', lat: -13.05, lon: -55.91, os: '10887', cliente: 'ADM DO BRASIL LTDA - LRV', embarcadoHoje: 428.9, checkin: true, status: 'Em dia' },
  { id: 'lm6', cidade: 'Campo Novo do Parecis', uf: 'MT', lat: -13.67, lon: -57.89, os: '10884', cliente: 'ADM DO BRASIL LTDA - CNP', embarcadoHoje: 301.2, checkin: true, status: 'Em dia' },
  { id: 'lm7', cidade: 'Rondonópolis', uf: 'MT', lat: -16.47, lon: -54.63, os: '10880', cliente: 'CUTRALE RONDONÓPOLIS', embarcadoHoje: 0, checkin: false, status: 'Com alerta' },
  { id: 'lm8', cidade: 'Primavera do Leste', uf: 'MT', lat: -15.56, lon: -54.30, os: '10876', cliente: 'ADM DO BRASIL LTDA - CARAZINHO', embarcadoHoje: 188.5, checkin: true, status: 'Em dia' },
  { id: 'lm9', cidade: 'Cuiabá', uf: 'MT', lat: -15.60, lon: -56.10, os: '10872', cliente: 'AGROPECUARIA MAGGI LTDA-CUIABA', embarcadoHoje: 94.3, checkin: true, status: 'Em dia' },
  { id: 'lm10', cidade: 'Água Boa', uf: 'MT', lat: -14.05, lon: -52.16, os: '10868', cliente: 'BUNGE ALIMENTOS S/A - MT', embarcadoHoje: 0, checkin: false, status: 'Sem check-in' },
  { id: 'lm11', cidade: 'Alta Floresta', uf: 'MT', lat: -9.88, lon: -56.09, os: '10864', cliente: 'CARGILL AGRICOLA S A', embarcadoHoje: 0, checkin: false, status: 'Sem movimento' },
  { id: 'lm12', cidade: 'Campo Grande', uf: 'MS', lat: -20.44, lon: -54.65, os: '10861', cliente: 'ADM DO BRASIL LTDA - MS', embarcadoHoje: 356.7, checkin: true, status: 'Em dia' },
  { id: 'lm13', cidade: 'Dourados', uf: 'MS', lat: -22.22, lon: -54.81, os: '10858', cliente: 'BUNGE ALIMENTOS S/A - MS', embarcadoHoje: 221.8, checkin: true, status: 'Em dia' },
  { id: 'lm14', cidade: 'São Gabriel do Oeste', uf: 'MS', lat: -19.39, lon: -54.57, os: '10855', cliente: 'INPASA AGROINDUSTRIAL S/A', embarcadoHoje: 0, checkin: false, status: 'Sem check-in' },
  { id: 'lm15', cidade: 'Chapadão do Sul', uf: 'MS', lat: -18.79, lon: -52.63, os: '10852', cliente: 'ADM DO BRASIL LTDA - CH. DO SUL', embarcadoHoje: 143.2, checkin: true, status: 'Em dia' },
  { id: 'lm16', cidade: 'Caarapó', uf: 'MS', lat: -22.63, lon: -54.82, os: '10849', cliente: 'ADM DO BRASIL LTDA - CAARAPÓ', embarcadoHoje: 0, checkin: false, status: 'Sem check-in' },
  { id: 'lm17', cidade: 'Rio Verde', uf: 'GO', lat: -17.79, lon: -50.92, os: '10846', cliente: 'CARGILL AGRICOLA S A - RIO VERDE', embarcadoHoje: 489.1, checkin: true, status: 'Em dia' },
  { id: 'lm18', cidade: 'Jataí', uf: 'GO', lat: -17.88, lon: -51.72, os: '10843', cliente: 'BUNGE ALIMENTOS S/A - GO', embarcadoHoje: 267.4, checkin: true, status: 'Em dia' },
  { id: 'lm19', cidade: 'Mineiros', uf: 'GO', lat: -17.57, lon: -52.55, os: '10840', cliente: 'INPASA AGROINDUSTRIAL S/A', embarcadoHoje: 0, checkin: false, status: 'Sem check-in' },
  { id: 'lm20', cidade: 'Cristalina', uf: 'GO', lat: -16.77, lon: -47.61, os: '10837', cliente: 'CARGILL AGRICOLA S A', embarcadoHoje: 112.6, checkin: true, status: 'Em dia' },
  { id: 'lm21', cidade: 'Itumbiara', uf: 'GO', lat: -18.42, lon: -49.22, os: '10834', cliente: 'A ZUCONELLI ARMAZENS GERAIS', embarcadoHoje: 0, checkin: false, status: 'Com alerta' },
  { id: 'lm22', cidade: 'Montividiu', uf: 'GO', lat: -17.45, lon: -51.17, os: '10831', cliente: 'BUNGE ALIMENTOS S/A - GO', embarcadoHoje: 98.3, checkin: true, status: 'Em dia' },
  { id: 'lm23', cidade: 'Chapadão do Céu', uf: 'GO', lat: -18.41, lon: -52.55, os: '10828', cliente: '3B ARMAZENS GERAIS', embarcadoHoje: 0, checkin: false, status: 'Sem check-in' },
  { id: 'lm24', cidade: 'Formosa', uf: 'GO', lat: -15.54, lon: -47.33, os: '10825', cliente: 'CARGILL AGRICOLA S A', embarcadoHoje: 0, checkin: false, status: 'Sem movimento' },
  { id: 'lm25', cidade: 'Cascavel', uf: 'PR', lat: -24.96, lon: -53.46, os: '10822', cliente: 'C.VALE COOPERATIVA', embarcadoHoje: 334.5, checkin: true, status: 'Em dia' },
  { id: 'lm26', cidade: 'Ponta Grossa', uf: 'PR', lat: -25.09, lon: -50.16, os: '10819', cliente: 'CARGILL AGRICOLA S A - PONTA GROSSA', embarcadoHoje: 276.8, checkin: true, status: 'Em dia' },
  { id: 'lm27', cidade: 'Londrina', uf: 'PR', lat: -23.31, lon: -51.16, os: '10816', cliente: 'COOAVIL - COOPERATIVA', embarcadoHoje: 0, checkin: false, status: 'Sem check-in' },
  { id: 'lm28', cidade: 'Maringá', uf: 'PR', lat: -23.42, lon: -51.94, os: '10813', cliente: 'ADM DO BRASIL LTDA PR', embarcadoHoje: 154.2, checkin: true, status: 'Em dia' },
  { id: 'lm29', cidade: 'Palotina', uf: 'PR', lat: -24.28, lon: -53.84, os: '10810', cliente: 'AGROGRÃO PALOTINA LTDA', embarcadoHoje: 0, checkin: false, status: 'Sem check-in' },
  { id: 'lm30', cidade: 'Guarapuava', uf: 'PR', lat: -25.39, lon: -51.46, os: '10807', cliente: 'SIPAL INDUSTRIAL', embarcadoHoje: 87.9, checkin: true, status: 'Em dia' },
  { id: 'lm31', cidade: 'Paranaguá', uf: 'PR', lat: -25.52, lon: -48.51, os: '10804', cliente: 'TERMINAL PORTUÁRIO PARANAGUÁ', embarcadoHoje: 721.3, checkin: true, status: 'Em dia' },
  { id: 'lm32', cidade: 'Passo Fundo', uf: 'RS', lat: -28.26, lon: -52.41, os: '10801', cliente: 'BUNGE ALIMENTOS S/A - RS', embarcadoHoje: 0, checkin: false, status: 'Sem check-in' },
  { id: 'lm33', cidade: 'Canoas', uf: 'RS', lat: -29.92, lon: -51.18, os: '10798', cliente: 'ADM DO BRASIL LTDA RS', embarcadoHoje: 198.4, checkin: true, status: 'Em dia' },
  { id: 'lm34', cidade: 'Santa Maria', uf: 'RS', lat: -29.68, lon: -53.81, os: '10795', cliente: 'ADM DO BRASIL LTDA - SANTA MARIA', embarcadoHoje: 0, checkin: false, status: 'Com alerta' },
  { id: 'lm35', cidade: 'Carazinho', uf: 'RS', lat: -28.28, lon: -52.79, os: '10792', cliente: 'ADM DO BRASIL LTDA - CARAZINHO', embarcadoHoje: 142.7, checkin: true, status: 'Em dia' },
  { id: 'lm36', cidade: 'Joaçaba', uf: 'SC', lat: -27.17, lon: -51.50, os: '10789', cliente: 'ADM DO BRASIL LTDA - SC', embarcadoHoje: 0, checkin: false, status: 'Sem check-in' },
  { id: 'lm37', cidade: 'Araguari', uf: 'MG', lat: -18.65, lon: -48.19, os: '10786', cliente: 'CARGILL AGRICOLA S A - MG', embarcadoHoje: 214.6, checkin: true, status: 'Em dia' },
  { id: 'lm38', cidade: 'Patrocínio', uf: 'MG', lat: -18.94, lon: -46.99, os: '10783', cliente: 'ADM DO BRASIL LTDA - MG', embarcadoHoje: 0, checkin: false, status: 'Sem check-in' },
  { id: 'lm39', cidade: 'Vilhena', uf: 'RO', lat: -12.74, lon: -60.15, os: '10780', cliente: 'ADM DO BRASIL LTDA - RO', embarcadoHoje: 86.2, checkin: true, status: 'Em dia' },
  { id: 'lm40', cidade: 'Paragominas', uf: 'PA', lat: -2.99, lon: -47.35, os: '10777', cliente: 'AGROFIDE TRADING AND FINANCE LTDA', embarcadoHoje: 0, checkin: false, status: 'Sem movimento' },
  { id: 'lm41', cidade: 'Barreiras', uf: 'BA', lat: -12.15, lon: -44.99, os: '10774', cliente: 'BUNGE ALIMENTOS S/A - BA', embarcadoHoje: 176.3, checkin: true, status: 'Em dia' },
  { id: 'lm42', cidade: 'Palmas', uf: 'TO', lat: -10.18, lon: -48.33, os: '10771', cliente: 'CARGILL AGRICOLA S A - TO', embarcadoHoje: 0, checkin: false, status: 'Sem check-in' },
  { id: 'lm43', cidade: 'Santos', uf: 'SP', lat: -23.96, lon: -46.33, os: '10768', cliente: 'TERMINAL PORTUÁRIO SANTOS', embarcadoHoje: 843.7, checkin: true, status: 'Em dia' },
];

/* ----------------------------- INTEGRA ---------------------------- */

export const INTEGRA_RESUMO = {
  tonsClassificadas: 48213.77,
  totalCargas: 1284,
  locaisEmbarque: 86,
  manifestado: 1102,
  pendente: 182,
  semDocumento: 97,
  comDocumento: 1187,
  comDocSemAtendente: 64,
  classDocEnviado: '00h 42m',
  envioTroca: '01h 18m',
  vinculoAtendente: '00h 24m',
  vinculoAtendenteTroca: '00h 51m',
  tempoTroca: '02h 06m',
};

export const CARGAS_POR_HORA: CargaHoraItem[] = [
  { hora: '00h', cargas: 12 }, { hora: '02h', cargas: 7 }, { hora: '04h', cargas: 9 },
  { hora: '06h', cargas: 38 }, { hora: '08h', cargas: 104 }, { hora: '10h', cargas: 147 },
  { hora: '12h', cargas: 121 }, { hora: '14h', cargas: 168 }, { hora: '16h', cargas: 152 },
  { hora: '18h', cargas: 96 }, { hora: '20h', cargas: 54 }, { hora: '22h', cargas: 28 },
];

export const CARGAS_POR_COORDENACAO: RankingClienteItem[] = [
  { cliente: 'FOB MT1', volume: 412 },
  { cliente: 'FOB MT2', volume: 238 },
  { cliente: 'FOB MS', volume: 196 },
  { cliente: 'FOB PR SUL', volume: 154 },
  { cliente: 'FOB MGO', volume: 128 },
  { cliente: 'FOB PR NORTE', volume: 96 },
  { cliente: 'FOB RS', volume: 60 },
];

export const CARGAS_POR_SUPERVISAO: RankingClienteItem[] = [
  { cliente: 'SORRISO MT', volume: 186 },
  { cliente: 'NOVA MUTUM MT', volume: 162 },
  { cliente: 'SINOP MT', volume: 148 },
  { cliente: 'RIO VERDE GO', volume: 128 },
  { cliente: 'CAMPO GRANDE MS', volume: 114 },
  { cliente: 'CASCAVEL PR', volume: 102 },
  { cliente: 'PASSO FUNDO RS', volume: 60 },
];

export const ATENDENTES_INTEGRA: AtendenteIntegraRow[] = [
  { id: 'ai1', atendente: 'SHARON FERREIRA DE FREITAS', classDocEnviado: '00h 31m', envioTroca: '01h 02m', vinculoAtendente: '00h 18m', vinculoAtendenteTroca: '00h 44m', tempoTroca: '01h 46m', locaisServico: 14, cargas: 218 },
  { id: 'ai2', atendente: 'BRENDA MARIANO ESPINDOLA', classDocEnviado: '00h 38m', envioTroca: '01h 11m', vinculoAtendente: '00h 22m', vinculoAtendenteTroca: '00h 49m', tempoTroca: '01h 58m', locaisServico: 12, cargas: 196 },
  { id: 'ai3', atendente: 'JOAO PEDRO PEREIRA BOTELHO', classDocEnviado: '00h 44m', envioTroca: '01h 21m', vinculoAtendente: '00h 26m', vinculoAtendenteTroca: '00h 54m', tempoTroca: '02h 11m', locaisServico: 11, cargas: 174 },
  { id: 'ai4', atendente: 'ADRIANA MARTINS', classDocEnviado: '00h 49m', envioTroca: '01h 28m', vinculoAtendente: '00h 29m', vinculoAtendenteTroca: '01h 02m', tempoTroca: '02h 24m', locaisServico: 9, cargas: 143 },
  { id: 'ai5', atendente: 'ADEMILSON CARVALHO DA SILVA', classDocEnviado: '00h 52m', envioTroca: '01h 34m', vinculoAtendente: '00h 31m', vinculoAtendenteTroca: '01h 08m', tempoTroca: '02h 39m', locaisServico: 8, cargas: 121 },
];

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
