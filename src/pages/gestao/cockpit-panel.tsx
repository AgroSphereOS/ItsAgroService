import { useMemo, useState } from 'react';
import { Gauge, RefreshCw, Search, Target, TrendingUp, UserCheck, Users } from 'lucide-react';
import { ChartCard, MetaTrack, SegmentedBar } from '../../components/charts/charts';
import { DataTable } from '../../components/ui/data-table/data-table';
import { Tabs } from '../../components/ui/tabs';
import { IconButton } from '../../components/ui/button';
import { Tooltip } from '../../components/ui/tooltip';
import { useToast } from '../../providers/toast-provider';
import { useLiveMetrics } from '../../hooks/use-live-metrics';
import { usoRealtime } from '../../hooks/use-live-status';
import { useSyncStatus } from '../../services/realtime-sync';
import { LiveBadge } from '../../components/ui/live-badge';
import {
  CARGOS_MATRIZ, COMPOSICAO_EFETIVO, COORDENACOES_PRODUCAO,
  LANCAMENTOS_DIARIOS, MATRIZ_COLABORADORES, PRODUCAO_META,
  TOTAL_LANCAMENTOS, formatPercent, formatTon,
  type CoordenacaoProducaoRow, type LancamentoDiarioRow, type MatrizColaboradoresRow,
} from '../../data/gestao-data';
import type { ColumnDef } from '../../types/data-grid';

type VisaoMatriz = 'coordenacao' | 'supervisao';

export function CockpitPanel() {
  const { toast } = useToast();
  const live = useLiveMetrics();
  const { sincronizadoEm, contexto } = usoRealtime();
  const syncStatus = useSyncStatus();
  const [visao, setVisao] = useState<VisaoMatriz>('coordenacao');
  const producao = {
    realizado: live.producaoRealizada,
    meta: live.metaProducao,
    percentualMeta: live.percentualMeta,
    mediaClassificador: live.mediaClassificador,
    mediaFte: live.mediaFte,
  };

  const totais = useMemo(() => COORDENACOES_PRODUCAO.reduce(
    (acc, r) => ({
      fte: acc.fte + r.fte,
      adm: acc.adm + r.adm,
      meta: acc.meta + r.meta,
      producao: acc.producao + r.producaoDia,
    }),
    { fte: 0, adm: 0, meta: 0, producao: 0 },
  ), []);

  const colunasCoordenacao: ColumnDef<CoordenacaoProducaoRow>[] = [
    {
      key: 'coordenacao', header: 'Coordenação',
      render: (r) => <strong className="cockpit-coord-name">{r.coordenacao}</strong>,
    },
    { key: 'fte', header: 'FTE', width: '80px', align: 'right', render: (r) => <span className="font-mono text-xs">{r.fte}</span> },
    { key: 'adm', header: 'ADM', width: '90px', align: 'right', render: (r) => <span className="font-mono text-xs">{formatTon(r.adm)}</span> },
    {
      key: 'percentualAdm', header: '% ADM', width: '90px', align: 'right',
      render: (r) => <span className="font-mono text-xs text-secondary">{formatPercent(r.percentualAdm)}</span>,
    },
    { key: 'ociosos', header: 'Ociosos', width: '90px', align: 'right', render: (r) => <span className="font-mono text-xs">{r.ociosos}</span> },
    { key: 'meta', header: 'Meta (t)', width: '130px', align: 'right', render: (r) => <span className="font-mono text-xs">{formatTon(r.meta)}</span> },
    {
      key: 'producaoDia', header: 'Prod. Dia (t)', width: '130px', align: 'right',
      render: (r) => <strong className={`font-mono text-xs ${r.producaoDia > 0 ? 'text-accent' : 'text-muted'}`}>{formatTon(r.producaoDia)}</strong>,
    },
    {
      key: 'percentualMeta', header: '% Meta', width: '150px',
      render: (r) => (
        <div className="cockpit-inline-bar">
          <span className="cockpit-bar-track">
            <span className="cockpit-bar-fill" style={{ width: `${Math.min(r.percentualMeta, 100)}%` }} />
          </span>
          <span className="font-mono text-[11px]">{formatPercent(r.percentualMeta)}</span>
        </div>
      ),
    },
    {
      key: 'percentualVolume', header: '% Volume', width: '150px',
      render: (r) => (
        <div className="cockpit-inline-bar">
          <span className="cockpit-bar-track">
            <span className="cockpit-bar-fill is-volume" style={{ width: `${Math.min(r.percentualVolume, 100)}%` }} />
          </span>
          <span className="font-mono text-[11px]">{formatPercent(r.percentualVolume)}</span>
        </div>
      ),
    },
  ];

  const colunasLancamentos: ColumnDef<LancamentoDiarioRow>[] = [
    {
      key: 'nome', header: 'Colaborador',
      render: (r) => (
        <div className="user-info">
          <span className="user-name">{r.nome}</span>
          <span className="user-subtext">{r.funcao}</span>
        </div>
      ),
    },
    {
      key: 'contrato', header: 'Contrato', width: '130px',
      render: (r) => (
        <span className={`status-pill ${r.contrato === 'Efetivo' ? 'status-pill-accent' : r.contrato === 'Intermitente' ? 'status-pill-blue' : 'status-pill-amber'}`}>
          {r.contrato}
        </span>
      ),
    },
    { key: 'coordenacao', header: 'Coordenação', width: '150px', render: (r) => <span className="text-xs text-secondary">{r.coordenacao}</span> },
    { key: 'supervisao', header: 'Supervisão', width: '170px', render: (r) => <span className="text-xs text-secondary">{r.supervisao}</span> },
    { key: 'data', header: 'Data', width: '110px', render: (r) => <span className="font-mono text-xs text-muted">{r.data}</span> },
    {
      key: 'tons', header: 'Tons', width: '120px', align: 'right',
      render: (r) => <strong className={`font-mono text-xs ${r.tons > 0 ? 'text-accent' : 'text-muted'}`}>{formatTon(r.tons)}</strong>,
    },
  ];

  const colunasMatriz: ColumnDef<MatrizColaboradoresRow>[] = [
    {
      key: 'coordenacao', header: visao === 'coordenacao' ? 'Coordenação' : 'Supervisão',
      render: (r) => <strong className="cockpit-coord-name">{r.coordenacao}</strong>,
    },
    ...CARGOS_MATRIZ.map((cargo) => ({
      key: cargo,
      header: cargo.replace('SUPERVISOR(A) OPERACIONAL', 'SUPERVISOR').replace('ASSISTENTE ADMINISTRATIVO', 'ASSIST. ADM'),
      width: '120px',
      align: 'center' as const,
      sortable: false,
      render: (r: MatrizColaboradoresRow) => {
        const v = r.valores[cargo];
        return v ? <span className="matriz-cell-value">{v}</span> : <span className="matriz-cell-empty">—</span>;
      },
    })),
    {
      key: 'total', header: 'Total', width: '90px', align: 'right',
      render: (r) => <strong className="text-accent font-mono text-xs">{r.total}</strong>,
    },
  ];

  return (
    <div className="cockpit-shell">
      {/* Linha de indicadores principais */}
      <div className="cockpit-top-grid">
        <ChartCard
          title="Produção × Meta"
          description="Acompanhamento do volume classificado no período"
          action={<LiveBadge updated={sincronizadoEm} context={contexto} label="Produ\u00e7\u00e3o em tempo real" cloud={syncStatus === 'online' || syncStatus === 'syncing'} />}
          className="cockpit-meta-card"
        >
          <div className="cockpit-meta-head">
            <strong className="cockpit-meta-value">{formatTon(producao.realizado)}</strong>
            <span className="cockpit-meta-of">de {formatTon(producao.meta)} t</span>
          </div>

          <MetaTrack
            percentual={producao.percentualMeta}
            percentualProjecao={live.percentualMeta}
            ariaLabel={`Produ\u00e7\u00e3o em ${formatPercent(producao.percentualMeta)} da meta`}
          />

          <div className="cockpit-meta-legend">
            <span>{formatPercent(producao.percentualMeta)} da meta</span>
            <span>Faltam {formatTon(Math.max(producao.meta - producao.realizado, 0))} t</span>
          </div>

          <p className="cockpit-projection">
            <TrendingUp size={13} className="text-accent" />
            No ritmo atual, o dia fecha em <strong>{formatPercent(live.percentualMeta)}</strong> da meta
            — <strong>{formatTon(live.producaoRealizada)} t</strong>
          </p>

          <div className="cockpit-averages">
            <div>
              <span>Média · Classificador</span>
              <strong>{formatTon(live.mediaClassificador)} t</strong>
            </div>
            <div>
              <span>Média · FTE</span>
              <strong>{formatTon(live.mediaFte)} t</strong>
            </div>
            <div>
              <span>Média · 7 dias</span>
              <strong>{formatTon(PRODUCAO_META.media7Dias)} t</strong>
            </div>
          </div>
        </ChartCard>

        <ChartCard title="Ociosos" description="Colaboradores sem lançamento no período" className="cockpit-idle-card">
          <div className="cockpit-idle">
            <strong className="cockpit-idle-value">0</strong>
            <span className="cockpit-idle-sub">de {live.efetivoTotal} · 0,0%</span>
            <div className="cockpit-idle-badge">
              <UserCheck size={15} />
              Nenhum ocioso no período
            </div>
          </div>
        </ChartCard>

        <ChartCard
          title="Composição do Efetivo · FTE"
          description="Distribuição do quadro ativo por função"
          className="cockpit-fte-card"
        >
          <div className="cockpit-fte-head">
            <div>
              <strong>{live.efetivoTotal}</strong>
              <span>FTE total</span>
            </div>
            <div className="cockpit-fte-split">
              <span><strong>{live.efetivoClassificadores}</strong> Classificadores</span>
              <span><strong>{live.efetivoTotal - live.efetivoClassificadores}</strong> Outros</span>
            </div>
          </div>

          <SegmentedBar itens={COMPOSICAO_EFETIVO} ariaLabel="Composição do efetivo por função" />

          <ul className="cockpit-fte-legend">
            {COMPOSICAO_EFETIVO.map((item) => (
              <li key={item.rotulo}>
                <span className="donut-dot" style={{ background: item.cor }} />
                <span className="cockpit-fte-label">{item.rotulo}</span>
                <strong>{item.quantidade}</strong>
                <small>{formatPercent(item.percentual)}</small>
              </li>
            ))}
          </ul>
        </ChartCard>
      </div>

      {/* Matriz por coordenação */}
      <section className="cockpit-section">
        <div className="cockpit-section-head">
          <div>
            <h2><Gauge size={15} className="text-accent" /> Produção por Coordenação</h2>
            <p>Totais do período: {totais.fte} FTE · meta {formatTon(totais.meta)} t · produzido {formatTon(totais.producao)} t</p>
          </div>
          <div className="cockpit-section-actions">
            <Tabs<VisaoMatriz>
              label="Visão da matriz de produção"
              value={visao}
              onChange={setVisao}
              items={[{ value: 'coordenacao', label: 'Coordenação' }, { value: 'supervisao', label: 'Supervisão' }]}
            />
            <Tooltip content="Atualizar cockpit">
              <IconButton
                icon={RefreshCw}
                label="Atualizar dados do cockpit"
                onClick={() => toast({ title: 'Cockpit atualizado', description: 'Indicadores recalculados para o período atual.', kind: 'info' })}
              />
            </Tooltip>
          </div>
        </div>

        <DataTable<CoordenacaoProducaoRow>
          columns={colunasCoordenacao}
          data={COORDENACOES_PRODUCAO}
          searchPlaceholder="Filtrar coordenação..."
          searchFields={['coordenacao']}
          selectable={false}
          defaultPageSize={10}
        />
      </section>

      {/* Produção diária */}
      <section className="cockpit-section">
        <div className="cockpit-section-head">
          <div>
            <h2><Target size={15} className="text-accent" /> Produção Diária</h2>
            <p>{TOTAL_LANCAMENTOS} lançamentos · {formatTon(producao.realizado)} t no período</p>
          </div>
          <span className="foundation-label"><Search size={14} /> {LANCAMENTOS_DIARIOS.length} de {TOTAL_LANCAMENTOS} exibidos</span>
        </div>

        <DataTable<LancamentoDiarioRow>
          columns={colunasLancamentos}
          data={LANCAMENTOS_DIARIOS}
          searchPlaceholder="Filtrar colaborador, coordenação ou supervisão..."
          searchFields={['nome', 'funcao', 'coordenacao', 'supervisao']}
          selectable={false}
          defaultPageSize={8}
          dateField="data"
          dateFieldLabel="Data do lançamento"
        />
      </section>

      {/* Colaboradores por coordenação */}
      <section className="cockpit-section">
        <div className="cockpit-section-head">
          <div>
            <h2><Users size={15} className="text-accent" /> Colaboradores por Coordenação</h2>
            <p>{live.efetivoTotal} colaboradores distribuídos na malha operacional</p>
          </div>
        </div>

        <DataTable<MatrizColaboradoresRow>
          columns={colunasMatriz}
          data={MATRIZ_COLABORADORES}
          searchPlaceholder="Filtrar coordenação..."
          searchFields={['coordenacao']}
          selectable={false}
          defaultPageSize={11}
          className="matriz-table"
        />
      </section>
    </div>
  );
}
