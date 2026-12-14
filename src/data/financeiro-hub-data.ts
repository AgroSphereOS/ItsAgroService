/* -------------------------------------------------------------
 * FINANCEIRO — Fluxo previsto e parâmetros do hub financeiro.
 * Valores de previsão são referências de planejamento da tesouraria
 * (entradas: faturamento previsto · saídas: contas a pagar previstas).
 * ------------------------------------------------------------- */

export interface FluxoMensalPrevisto {
  mes: string;
  entradas: number;
  saidas: number;
}

export const COR_GRUPO_PAGAR: Record<string, string> = {
  RH: '#5fb0e5',
  Administrativo: '#8c9d7d',
  'Caixa Operacional': '#b6e77e',
  'Jurídico': '#ee827b',
  Adiantamentos: '#e9ba69',
};
