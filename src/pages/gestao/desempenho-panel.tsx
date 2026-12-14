import { CheckCircle2, Clock, Flag, Gauge, Lock, ShieldAlert, Timer, TriangleAlert, UserX } from 'lucide-react';
import { ChartCard, ColumnChart, DonutChart, Sparkline } from '../../components/charts/charts';
import { DataTable } from '../../components/ui/data-table/data-table';
import {
  formatPercent, type AtencaoColaboradorRow, type RankingBloqueioItem,
} from '../../data/gestao-data';
import type { ColumnDef } from '../../types/data-grid';
import { usePainel } from '../../dados/dados';

const ICONES_KPI = {
  dk1: CheckCircle2, dk2: Clock, dk3: TriangleAlert,
  dk4: Lock, dk5: UserX, dk6: Flag,
} as const;

const MESES_CURTOS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export function DesempenhoPanel() {
  const { COLABORADORES_ATENCAO, CHECKIN_DISTRIBUICAO, DESEMPENHO_KPIS, INDICES_DESEMPENHO, RANKING_BLOQUEIOS, SERIE_BLOQUEIOS_DIA, SERIE_CONFIABILIDADE, SERIE_PROATIVIDADE, SERIE_REGULARIDADE } = usePainel();
  const colunasAtencao: ColumnDef<AtencaoColaboradorRow>[] = [
    {
      key: 'funcionario', header: 'Colaborador',
      render: (r) => (
        <div className="user-info">
          <span className="user-name">{r.funcionario}</span>
          <span className="user-subtext">{r.coordenacao} · {r.supervisao}</span>
        </div>
      ),
    },
    {
      key: 'problema', header: 'Problema', width: '260px',
      render: (r) => (
        <span className={`status-pill ${r.severidade === 'critico' ? 'status-pill-amber' : r.severidade === 'alerta' ? 'status-pill-blue' : 'status-pill-neutral'}`}>
          <ShieldAlert size={11} />{r.problema}
        </span>
      ),
    },
    { key: 'tempo', header: 'Tempo', width: '110px', render: (r) => <span className="font-mono text-xs text-secondary">{r.tempo}</span> },
    { key: 'os', header: 'O.S.', width: '100px', render: (r) => <span className="id-badge">#{r.os}</span> },
  ];

  const colunasBloqueios: ColumnDef<RankingBloqueioItem & { id: string }>[] = [
    {
      key: 'posicao', header: '#', width: '60px',
      render: (r) => <span className={`rank-badge ${r.posicao <= 3 ? 'is-top' : ''}`}>{r.posicao}</span>,
    },
    {
      key: 'colaborador', header: 'Colaborador',
      render: (r) => (
        <div className="user-info">
          <span className="user-name">{r.colaborador}</span>
          <span className="user-subtext">{r.coordenacao}</span>
        </div>
      ),
    },
    {
      key: 'bloqueios', header: 'Bloqueios', width: '120px', align: 'right',
      render: (r) => <strong className="font-mono text-xs text-warning">{r.bloqueios}</strong>,
    },
  ];

  const totalCheckin = CHECKIN_DISTRIBUICAO.reduce((a, i) => a + i.quantidade, 0);

  return (
    <div className="desempenho-shell">
      {/* KPIs de status */}
      <div className="desempenho-kpi-grid">
        {DESEMPENHO_KPIS.map((kpi) => {
          const Icone = ICONES_KPI[kpi.id as keyof typeof ICONES_KPI] ?? CheckCircle2;
          return (
            <div key={kpi.id} className={`desempenho-kpi tom-${kpi.tom}`}>
              <span className="desempenho-kpi-icon"><Icone size={18} /></span>
              <div className="desempenho-kpi-body">
                <span className="desempenho-kpi-label">{kpi.rotulo}</span>
                <strong>{kpi.valor}</strong>
                <small>{formatPercent(kpi.percentual)}</small>
              </div>
            </div>
          );
        })}
      </div>

      {/* Colaboradores que precisam de atenção */}
      <ChartCard
        title="Colaboradores que precisam de atenção"
        description="Pendências ativas que podem bloquear a operação hoje"
        action={<span className="status-pill status-pill-amber"><TriangleAlert size={11} />{COLABORADORES_ATENCAO.length} em aberto</span>}
      >
        <DataTable<AtencaoColaboradorRow>
          columns={colunasAtencao}
          data={COLABORADORES_ATENCAO}
          searchPlaceholder="Buscar colaborador, problema ou O.S...."
          searchFields={['funcionario', 'problema', 'coordenacao', 'supervisao', 'os']}
          selectable={false}
          defaultPageSize={5}
        />
      </ChartCard>

      {/* Linha de análises */}
      <div className="desempenho-grid">
        <ChartCard title="Regularidade de check-in" description="Distribuição dos check-ins de hoje">
          <DonutChart
            itens={CHECKIN_DISTRIBUICAO}
            ariaLabel="Distribuição de regularidade de check-in"
            centroValor={String(totalCheckin)}
            centroRotulo="check-ins"
          />
        </ChartCard>

        <ChartCard title="Ranking de bloqueios" description="Colaboradores com mais bloqueios no período">
          <DataTable<RankingBloqueioItem & { id: string }>
            columns={colunasBloqueios}
            data={RANKING_BLOQUEIOS.map((r) => ({ ...r, id: String(r.posicao) }))}
            searchPlaceholder="Buscar colaborador..."
            searchFields={['colaborador', 'coordenacao']}
            selectable={false}
            defaultPageSize={5}
          />
        </ChartCard>

        <ChartCard title="Índice de proatividade" description="Média geral do período">
          <div className="indice-destaque">
            <strong className="text-accent">{formatPercent(INDICES_DESEMPENHO.proatividade)}</strong>
            <span>média geral</span>
          </div>
          <Sparkline valores={SERIE_PROATIVIDADE} ariaLabel="Evolução do índice de proatividade" />
        </ChartCard>

        <ChartCard title="Intervalo entre cargas" description="Tempo médio entre lançamentos">
          <div className="indice-destaque">
            <strong>{INDICES_DESEMPENHO.intervaloMedioCargas}</strong>
            <span>média geral</span>
          </div>
          <div className="indice-nota">
            <Timer size={14} className="text-accent" />
            Intervalos acima de 4h geram alerta automático para a supervisão.
          </div>
        </ChartCard>
      </div>

      {/* Séries temporais */}
      <div className="desempenho-series-grid">
        <ChartCard title="Bloqueios por dia" description={`Total no período: ${SERIE_BLOQUEIOS_DIA.reduce((a, b) => a + b, 0)}`}>
          <ColumnChart
            labels={MESES_CURTOS}
            valores={SERIE_BLOQUEIOS_DIA}
            ariaLabel="Bloqueios registrados por período"
            cor="#ee827b"
            altura={140}
          />
        </ChartCard>

        <ChartCard title="Regularidade de check-in" description={`Média: ${formatPercent(INDICES_DESEMPENHO.regularidadeCheckin)}`}>
          <Sparkline valores={SERIE_REGULARIDADE} ariaLabel="Evolução da regularidade de check-in" cor="#5fb0e5" altura={120} />
        </ChartCard>

        <ChartCard title="Índice de confiabilidade (ICO)" description={`Média: ${formatPercent(INDICES_DESEMPENHO.confiabilidade)}`}>
          <Sparkline valores={SERIE_CONFIABILIDADE} ariaLabel="Evolução do índice de confiabilidade" cor="#a78bda" altura={120} />
        </ChartCard>

        <ChartCard title="Lançamentos em menos de 5 minutos" description="Percentual de lançamentos rápidos">
          <div className="indice-destaque">
            <strong className="text-accent">{formatPercent(INDICES_DESEMPENHO.lancamentosRapidos)}</strong>
            <span>dos lançamentos</span>
          </div>
          <div className="indice-nota">
            <Gauge size={14} className="text-accent" />
            Mede a agilidade do classificador no registro da carga.
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
