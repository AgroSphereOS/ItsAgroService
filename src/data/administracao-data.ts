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

/* Helpers */
export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

export function formatToneladas(value: number): string {
  return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(value)} t`;
}

export const MESES_ABREVIADOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const MESES_COMPLETOS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
