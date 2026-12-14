/* -------------------------------------------------------------
 * OPERAÇÃO — Locais, Integra, Produtores, Produtos, Transportes
 * Base fiel às telas do sistema IT'S AgroService
 * ------------------------------------------------------------- */

export interface CoordenacaoRecord {
  id: string;
  nome: string;
  coordenador: string;
  telefone: string;
  localizacao: string;
  uf: string;
}

export interface SupervisaoRecord {
  id: string;
  nome: string;
  supervisor: string;
  coordenacaoId: string;
  coordenacaoNome: string;
  totalLocais: number;
}

export interface VinculoRecord {
  id: string;
  cidade: string;
  uf: string;
  tipoLocal: string;
  supervisaoId: string;
  supervisaoNome: string;
  coordenacaoNome: string;
}

export interface TipoLocalRecord {
  id: string;
  nome: string;
  requerDistanciaMaxima: boolean;
  descricao: string;
}

export interface LocalServicoRecord {
  id: string;
  nome: string;
  telefone: string;
  tipo: string;
  localizacao: string;
  uf: string;
  distanciaMaximaKm: number;
  supervisaoNome: string;
}

export interface TipoArquivoIntegraRecord {
  id: string;
  nome: string;
  quemPodeEnviar: 'Cliente / Transportadora' | 'Classificador' | 'Ambos';
  permiteAgendamento: boolean;
  obrigatorio: boolean;
}

export interface TipoPendenciaIntegraRecord {
  id: string;
  descricao: string;
  categoria: 'Filial' | 'Classificadora' | 'Logística';
  prazoHoras: number;
}

export interface ProdutorRecord {
  id: string;
  documento: string;
  tipoDocumento: 'CPF' | 'CNPJ';
  nome: string;
  telefone: string;
  cidade: string;
  uf: string;
  ativo: boolean;
}

export interface ProdutoRecord {
  id: string;
  nome: string;
  tipoId: string | null;
  safra?: string;
  padrao: boolean;
}

export interface TipoProdutoRecord {
  id: string;
  nome: string;
  descricao: string;
  exigeCertificacao: boolean;
}

export interface TransportadoraRecord {
  id: string;
  nome: string;
  cnpj: string;
  contato: string;
  telefone: string;
  telefoneContato: string;
  regiao: string;
  status: 'Ativa' | 'Inativa';
}

export interface ResultadoAuditoriaRecord {
  id: string;
  nome: string;
  precisaValor: boolean;
  categoria: 'Qualidade' | 'Operacional' | 'Financeira';
}

export type ClasseSemente = 'Capim daninho' | 'Praga quarentenária' | 'Infestante' | 'Contaminante' | 'Não classificada';
export type RiscoSemente = 'Alto' | 'Médio' | 'Baixo' | 'Informativo';

export interface SementeRestritivaRecord {
  id: string;
  nome: string;
  nomeCientifico?: string;
  aliasPopular?: string;
  classe: ClasseSemente;
  risco: RiscoSemente;
  ativo: boolean;
  ocorrencias: number;
}

export type TipoServico = 'Classificação' | 'Laboratório' | 'Documentação' | 'Monitoramento' | 'Regularização';
export type FaseServico = 'Entrada' | 'FOB' | 'Saída' | 'Geral';

export interface ServicoRecord {
  id: string;
  nome: string;
  tipo: TipoServico;
  fase: FaseServico;
  exigeValor: boolean;
  unidadeCobranca: 'Por carga' | 'Por laudo' | 'Por diária' | 'Fixo';
  ativo: boolean;
}

export interface TagPedagioRecord {
  id: string;
  numero: string;
  status: 'Disponível' | 'Vinculada' | 'Bloqueada';
  transportadora?: string;
  veiculo?: string;
  criadaEm: string;
}

/* ----------------------- SEEDS ----------------------- */

export const CLASSES_SEMENTE: ClasseSemente[] = ['Capim daninho', 'Praga quarentenária', 'Infestante', 'Contaminante', 'Não classificada'];
export const RISCOS_SEMENTE: RiscoSemente[] = ['Alto', 'Médio', 'Baixo', 'Informativo'];
export const TIPOS_SERVICO: TipoServico[] = ['Classificação', 'Laboratório', 'Documentação', 'Monitoramento', 'Regularização'];
export const FASES_SERVICO: FaseServico[] = ['Entrada', 'FOB', 'Saída', 'Geral'];
export const UNIDADES_COBRANCA = ['Por carga', 'Por laudo', 'Por diária', 'Fixo'] as const;

/* Helpers */
export function isTagValida(numero: string): boolean {
  return /^\d{11}$/.test(numero.replace(/\D/g, ''));
}

export function maskCpf(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 11);
  return d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

export function maskCnpj(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 14);
  return d.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d{1,2})$/, '$1-$2');
}

export function maskPhone(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 10) return d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d{1,4})$/, '$1-$2');
  return d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d{1,4})$/, '$1-$2');
}

