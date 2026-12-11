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

export const FLUXO_PREVISTO: FluxoMensalPrevisto[] = [
  { mes: 'JAN', entradas: 1820000, saidas: 1410000 },
  { mes: 'FEV', entradas: 2140000, saidas: 1625000 },
  { mes: 'MAR', entradas: 2475000, saidas: 1780000 },
  { mes: 'ABR', entradas: 2310000, saidas: 1690000 },
  { mes: 'MAI', entradas: 2060000, saidas: 1585000 },
  { mes: 'JUN', entradas: 1745000, saidas: 1320000 },
  { mes: 'JUL', entradas: 1590000, saidas: 1260000 },
  { mes: 'AGO', entradas: 1480000, saidas: 1195000 },
  { mes: 'SET', entradas: 1365000, saidas: 1140000 },
  { mes: 'OUT', entradas: 1290000, saidas: 1085000 },
  { mes: 'NOV', entradas: 1210000, saidas: 1040000 },
  { mes: 'DEZ', entradas: 1560000, saidas: 1310000 },
];

export const FORNECEDORES_HOMOLOGADOS_TOTAL = 8;

export const COR_GRUPO_PAGAR: Record<string, string> = {
  RH: '#5fb0e5',
  Administrativo: '#8c9d7d',
  'Caixa Operacional': '#b6e77e',
  'Jurídico': '#ee827b',
  Adiantamentos: '#e9ba69',
};
