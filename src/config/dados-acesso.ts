import { pertenceAoCliente, podeAcessarTela, type Perfil } from './access';
import type { ScreenId } from '../types/platform';

/**
 * Quem recebe cada conjunto de dados dos painéis.
 *
 * Usado pelo servidor (`/api/dados`) e pelo modo demo, para os dois aplicarem
 * a mesma regra. Um conjunto só é entregue a quem pode abrir pelo menos uma
 * das telas listadas; o resto chega vazio.
 */
export const TELAS_DO_PAINEL: Record<string, readonly ScreenId[]> = {
  // O mapa aparece no início de todos os perfis e no assistente.
  // Para o perfil Cliente, só as ordens da própria empresa (ver filtrarPainel).
  LOCAIS_MAPA: ['home', 'shipments', 'assistant'],

  COLABORADORES_ATENCAO: ['performance'],
  CHECKIN_DISTRIBUICAO: ['performance'],
  DESEMPENHO_KPIS: ['performance'],
  INDICES_DESEMPENHO: ['performance'],
  RANKING_BLOQUEIOS: ['performance'],
  SERIE_BLOQUEIOS_DIA: ['performance'],
  SERIE_CONFIABILIDADE: ['performance'],
  SERIE_PROATIVIDADE: ['performance'],
  SERIE_REGULARIDADE: ['performance'],

  ATENDENTES_INTEGRA: ['document-flow'],
  CARGAS_POR_COORDENACAO: ['document-flow'],
  CARGAS_POR_HORA: ['document-flow'],
  CARGAS_POR_SUPERVISAO: ['document-flow'],
  INTEGRA_RESUMO: ['document-flow'],

  CONTAS_RESUMO: ['dashboards'],
  FATURAMENTO_INDICADORES: ['dashboards'],
  ORDEM_SERVICO_RESUMO: ['dashboards'],
  RANKING_PRODUCAO: ['dashboards'],
  SERIE_ANUAL: ['dashboards'],

  CARGOS_MATRIZ: ['cockpit'],
  COMPOSICAO_EFETIVO: ['cockpit'],
  COORDENACOES_PRODUCAO: ['cockpit'],
  LANCAMENTOS_DIARIOS: ['cockpit'],
  MATRIZ_COLABORADORES: ['cockpit'],
  PRODUCAO_META: ['cockpit'],
  TOTAL_LANCAMENTOS: ['cockpit'],
};

/** Valor "vazio" do mesmo formato: listas viram [], números 0, textos ''. */
export function vazioDoMesmoFormato(valor: unknown): unknown {
  if (Array.isArray(valor)) return [];
  if (typeof valor === 'number') return 0;
  if (typeof valor === 'string') return '';
  if (typeof valor === 'boolean') return false;
  if (valor && typeof valor === 'object') {
    return Object.fromEntries(Object.entries(valor).map(([chave, v]) => [chave, vazioDoMesmoFormato(v)]));
  }
  return null;
}

/**
 * Recorta o painel para o perfil. Conjuntos desconhecidos nunca são
 * entregues, para um dado novo no banco não vazar antes de ter regra.
 */
export function filtrarPainel(
  painel: Record<string, unknown>,
  perfil: Perfil,
  empresa: string | null,
): Record<string, unknown> {
  const saida: Record<string, unknown> = {};
  for (const [chave, valor] of Object.entries(painel)) {
    const telas = TELAS_DO_PAINEL[chave];
    const liberado = telas !== undefined && telas.some((tela) => podeAcessarTela(perfil, tela));
    if (!liberado) {
      saida[chave] = vazioDoMesmoFormato(valor);
      continue;
    }
    if (chave === 'LOCAIS_MAPA' && perfil === 'cliente' && Array.isArray(valor)) {
      saida[chave] = valor.filter((local) =>
        pertenceAoCliente(String((local as { cliente?: unknown }).cliente ?? ''), empresa));
      continue;
    }
    saida[chave] = valor;
  }
  return saida;
}
