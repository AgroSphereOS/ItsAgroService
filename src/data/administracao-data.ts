/* -------------------------------------------------------------
 * ADMINISTRAÇÃO & TESOURARIA — Tipos e base fiel ao sistema IT'S
 * ------------------------------------------------------------- */

export interface ContaBancariaRecord {
  id: string;
  identificacao: string;
  bancoCodigo: string;
  bancoNome: string;
  agencia: string;
  conta: string;
  tipo: 'Corrente' | 'Aplicação' | 'Cartão Pré-pago';
  saldo: number;
  moeda: 'BRL';
  criadaEm: string;
}

export interface CartaoDespesaRecord {
  id: string;
  nome: string;
  finalQuatro: string;
  titular: string;
  bandeira: 'Visa' | 'Mastercard' | 'Elo';
  limiteMensal: number;
  diaFechamento: number;
  diaVencimento: number;
  ativo: boolean;
  criadoEm: string;
}

export type GrupoContaPagar = 'RH' | 'Administrativo' | 'Caixa Operacional' | 'Jurídico' | 'Adiantamentos';

export interface RubricaContaPagarRecord {
  id: string;
  grupo: GrupoContaPagar;
  nome: string;
  visivelNoAplicativo: boolean;
  ativo: boolean;
}

export interface TipoDocumentoPagarRecord {
  id: string;
  nome: string;
  visivelNoAplicativo: boolean;
  exigeFiscal: boolean;
}

export interface MetaMensalRecord {
  ano: number;
  mes: number; // 1-12
  toneladas: number;
  atualizadaEm: string;
}

export interface AuditLogRecord {
  id: string;
  usuario: string;
  acao: string;
  modulo: string;
  descricao: string;
  dataHora: string;
  tipo: 'criacao' | 'edicao' | 'exclusao' | 'configuracao' | 'sessao' | 'exportacao';
  /** Registro afetado (coleção e id), para o histórico da ficha. */
  registro?: { chave: string; id: string };
  /** O que mudou, campo a campo. */
  alteracoes?: AlteracaoCampo[];
}

export interface AlteracaoCampo {
  campo: string;
  de: string;
  para: string;
}

/* Seeds baseadas nas telas do sistema IT'S AgroService */

export const INITIAL_CONTAS_BANCARIAS: ContaBancariaRecord[] = [
  { id: 'cb1', identificacao: 'AMAGGI', bancoCodigo: '247', bancoNome: 'ALS (Banco Agro)', agencia: '24601-8', conta: '0812', tipo: 'Corrente', saldo: 15269.22, moeda: 'BRL', criadaEm: '2024-02-11T10:00:00-03:00' },
  { id: 'cb2', identificacao: 'BTG CONECTA AGRO', bancoCodigo: '208', bancoNome: 'Banco BTG Pactual S.A.', agencia: '0050', conta: '3608866-4', tipo: 'Aplicação', saldo: -168685.17, moeda: 'BRL', criadaEm: '2024-05-02T10:00:00-03:00' },
  { id: 'cb3', identificacao: "BTG IT'S", bancoCodigo: '208', bancoNome: 'Banco BTG Pactual S.A.', agencia: '0050', conta: '1468314-8', tipo: 'Corrente', saldo: 52701.63, moeda: 'BRL', criadaEm: '2024-06-19T10:00:00-03:00' },
  { id: 'cb4', identificacao: 'ITAÚ', bancoCodigo: '341', bancoNome: 'Banco ItaúBank S.A.', agencia: '6571', conta: '991154', tipo: 'Corrente', saldo: 1426765.42, moeda: 'BRL', criadaEm: '2023-11-08T10:00:00-03:00' },
  { id: 'cb5', identificacao: 'SICOOB', bancoCodigo: '756', bancoNome: 'Banco Cooperativo do Brasil S.A. — Bancoob', agencia: '3325', conta: '195789', tipo: 'Corrente', saldo: -1280858.70, moeda: 'BRL', criadaEm: '2024-01-22T10:00:00-03:00' }
];

export const INITIAL_CARTOES_DESPESA: CartaoDespesaRecord[] = [];

export const INITIAL_RUBRICAS_CONTA_PAGAR: RubricaContaPagarRecord[] = [
  { id: 'rc1', grupo: 'RH', nome: '13º Salário', visivelNoAplicativo: false, ativo: true },
  { id: 'rc2', grupo: 'RH', nome: 'Adiantamento de Salário', visivelNoAplicativo: true, ativo: true },
  { id: 'rc3', grupo: 'RH', nome: 'Adicional Noturno', visivelNoAplicativo: true, ativo: true },
  { id: 'rc4', grupo: 'RH', nome: 'Ajuda de Custo', visivelNoAplicativo: true, ativo: true },
  { id: 'rc5', grupo: 'Jurídico', nome: 'Ação Trabalhista', visivelNoAplicativo: false, ativo: true },
  { id: 'rc6', grupo: 'Administrativo', nome: 'Administrativo — Diversos', visivelNoAplicativo: false, ativo: true },
  { id: 'rc7', grupo: 'Administrativo', nome: 'Alimentação (Escritório)', visivelNoAplicativo: false, ativo: true },
  { id: 'rc8', grupo: 'Caixa Operacional', nome: 'Alimentação (Operacional)', visivelNoAplicativo: true, ativo: true },
  { id: 'rc9', grupo: 'Caixa Operacional', nome: 'Hospedagem em Operação', visivelNoAplicativo: true, ativo: true },
  { id: 'rc10', grupo: 'Adiantamentos', nome: 'Adiantamento de Viagem', visivelNoAplicativo: true, ativo: true },
  { id: 'rc11', grupo: 'Adiantamentos', nome: 'Adiantamento Geral', visivelNoAplicativo: false, ativo: true }
];

export const INITIAL_TIPOS_DOC_PAGAR: TipoDocumentoPagarRecord[] = [
  { id: 'dp1', nome: 'BOLETO', visivelNoAplicativo: true, exigeFiscal: false },
  { id: 'dp2', nome: 'NOTA FISCAL', visivelNoAplicativo: true, exigeFiscal: true },
  { id: 'dp3', nome: 'OUTROS', visivelNoAplicativo: true, exigeFiscal: false }
];

export const INITIAL_METAS: MetaMensalRecord[] = [];

/* Helpers */
export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

export function formatToneladas(value: number): string {
  return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(value)} t`;
}

export const MESES_ABREVIADOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const MESES_COMPLETOS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
