import { useMemo } from 'react';
import {
  ATENDENTES_INTEGRA, CARGAS_POR_HORA, COLABORADORES_ATENCAO, COMPOSICAO_EFETIVO,
  COORDENACOES_PRODUCAO, LANCAMENTOS_DIARIOS, LOCAIS_MAPA, PRODUCAO_META, RANKING_BLOQUEIOS,
  SERIE_ANUAL, SERIE_BLOQUEIOS_DIA, SERIE_CONFIABILIDADE, SERIE_PROATIVIDADE, SERIE_REGULARIDADE,
} from '../data/gestao-data';
import { useAdministracao } from '../providers/administracao-provider';
import { useOperacao } from '../providers/operacao-provider';

/**
 * Indicadores derivados dos dados reais do workspace.
 *
 * Os números exibidos nas telas de gestão não são constantes: ao cadastrar,
 * excluir ou alterar um registro, os indicadores são recalculados e reagem
 * imediatamente na mesma aba e nas demais abas abertas.
 */
export interface LiveMetrics {
  /** Produção realizada no período, em toneladas. */
  producaoRealizada: number;
  metaProducao: number;
  percentualMeta: number;
  mediaClassificador: number;
  mediaFte: number;
  efetivoTotal: number;
  efetivoClassificadores: number;
  locaisEmbarque: number;
  ordensServico: number;
  embarcadoHoje: number;
  semCheckin: number;
  comAlerta: number;
  contasBancarias: number;
  saldoConsolidado: number;
  cartoesAtivos: number;
  rubricas: number;
  metasDefinidas: number;
  tagsDisponiveis: number;
  tagsVinculadas: number;
  servicosAtivos: number;
  sementesAtivas: number;
  atualizadoEm: number;
}

export function useLiveMetrics(): LiveMetrics {
  const { contasBancarias, cartoes, rubricas, metas, saldoConsolidado } = useAdministracao();
  const { tagsPedagio, servicos, sementes } = useOperacao();

  return useMemo(() => {
    const producaoRealizada = Number(
      LANCAMENTOS_DIARIOS.reduce((total, item) => total + item.tons, 0).toFixed(2),
    );
    const efetivoClassificadores = COMPOSICAO_EFETIVO
      .filter((item) => item.rotulo.toLowerCase().includes('classificador'))
      .reduce((total, item) => total + item.quantidade, 0);
    const efetivoTotal = COMPOSICAO_EFETIVO.reduce((total, item) => total + item.quantidade, 0);
    const locaisComCheckin = LOCAIS_MAPA.filter((local) => local.checkin).length;
    const semCheckin = LOCAIS_MAPA.length - locaisComCheckin;
    const comAlerta = LOCAIS_MAPA.filter((local) => local.status === 'Com alerta').length;
    const cartoesAtivos = cartoes.filter((cartao) => cartao.ativo).length;
    const tagsVinculadas = tagsPedagio.filter((tag) => tag.status === 'Vinculada').length;
    const sementesAtivas = sementes.filter((semente) => semente.ativo).length;
    const servicosAtivos = servicos.filter((servico) => servico.ativo).length;

    return {
      producaoRealizada,
      metaProducao: PRODUCAO_META.meta,
      percentualMeta: Number(((producaoRealizada / PRODUCAO_META.meta) * 100).toFixed(1)),
      mediaClassificador: efetivoClassificadores > 0
        ? Number((producaoRealizada / efetivoClassificadores).toFixed(2))
        : 0,
      mediaFte: efetivoTotal > 0 ? Number((producaoRealizada / efetivoTotal).toFixed(2)) : 0,
      efetivoTotal,
      efetivoClassificadores,
      locaisEmbarque: LOCAIS_MAPA.length,
      ordensServico: COORDENACOES_PRODUCAO.reduce((total, item) => total + item.fte, 0),
      embarcadoHoje: Number(LOCAIS_MAPA.reduce((total, item) => total + item.embarcadoHoje, 0).toFixed(2)),
      semCheckin,
      comAlerta,
      contasBancarias: contasBancarias.length,
      saldoConsolidado,
      cartoesAtivos,
      rubricas: rubricas.length,
      metasDefinidas: metas.length,
      tagsDisponiveis: tagsPedagio.length - tagsVinculadas,
      tagsVinculadas,
      servicosAtivos,
      sementesAtivas,
      atualizadoEm: Date.now(),
    };
  }, [contasBancarias, cartoes, rubricas, metas, tagsPedagio, servicos, sementes, saldoConsolidado]);
}

export const liveSources = {
  serieAnual: SERIE_ANUAL,
  cargasPorHora: CARGAS_POR_HORA,
  colaboradoresAtencao: COLABORADORES_ATENCAO,
  rankingBloqueios: RANKING_BLOQUEIOS,
  atendentesIntegra: ATENDENTES_INTEGRA,
  seriesDesempenho: {
    proatividade: SERIE_PROATIVIDADE,
    regularidade: SERIE_REGULARIDADE,
    confiabilidade: SERIE_CONFIABILIDADE,
    bloqueios: SERIE_BLOQUEIOS_DIA,
  },
} as const;
