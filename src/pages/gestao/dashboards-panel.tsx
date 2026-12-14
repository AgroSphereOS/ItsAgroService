import { useState } from 'react';
import { BarChart3, Check, ClipboardList, LayoutGrid, Receipt, TrendingUp, Trophy, Wallet } from 'lucide-react';
import { AreaChart, BarChartH, ChartCard } from '../../components/charts/charts';
import { Button } from '../../components/ui/button';
import { usePersistentState } from '../../hooks/use-persistent-state';
import {
  formatCompacto, formatMoeda, formatTon,
} from '../../data/gestao-data';
import { cn } from '../../utils/cn';
import { usePainel } from '../../dados/dados';

type WidgetId = 'producao-anual' | 'faturamento' | 'contas' | 'ordem-servico' | 'ranking';

const WIDGETS: { id: WidgetId; label: string; icone: typeof BarChart3 }[] = [
  { id: 'producao-anual', label: 'Produção Anual', icone: TrendingUp },
  { id: 'ranking', label: 'Ranking de Produção', icone: Trophy },
  { id: 'faturamento', label: 'Faturamento', icone: Receipt },
  { id: 'ordem-servico', label: 'Ordem de Serviço', icone: ClipboardList },
  { id: 'contas', label: 'Contas a Pagar/Receber', icone: Wallet },
];

const TODOS: WidgetId[] = WIDGETS.map((w) => w.id);
const isWidgetList = (v: unknown): v is WidgetId[] =>
  Array.isArray(v) && v.every((i) => typeof i === 'string' && TODOS.includes(i as WidgetId));

export function DashboardsPanel() {
  const { CONTAS_RESUMO, FATURAMENTO_INDICADORES, ORDEM_SERVICO_RESUMO, RANKING_PRODUCAO, SERIE_ANUAL } = usePainel();
  const [ativos, setAtivos] = usePersistentState<WidgetId[]>('agrosphere.gestao.widgets', () => TODOS, isWidgetList);
  const [menuAberto, setMenuAberto] = useState(false);

  const toggle = (id: WidgetId) =>
    setAtivos((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  const visivel = (id: WidgetId) => ativos.includes(id);

  return (
    <div className="dashboards-shell">
      <div className="dashboards-toolbar">
        <div>
          <h2 className="dash-title">Painel de indicadores</h2>
          <p className="dash-subtitle">{ativos.length} de {TODOS.length} widgets ativos · configuração salva neste navegador</p>
        </div>
        <div className="widget-menu-wrap">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setMenuAberto((v) => !v)}
            aria-expanded={menuAberto}
            aria-haspopup="true"
          >
            <LayoutGrid size={15} /> Widgets
          </Button>
          {menuAberto && (
            <>
              <button type="button" className="widget-menu-backdrop" aria-label="Fechar menu de widgets" onClick={() => setMenuAberto(false)} />
              <div className="widget-menu" role="menu">
                <span className="widget-menu-title">Exibir no painel</span>
                {WIDGETS.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={visivel(w.id)}
                    className={cn('widget-menu-item', visivel(w.id) && 'is-on')}
                    onClick={() => toggle(w.id)}
                  >
                    <w.icone size={15} />
                    <span>{w.label}</span>
                    {visivel(w.id) && <Check size={14} className="text-accent" />}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="dashboards-grid">
        {visivel('producao-anual') && (
          <ChartCard
            title="Produção Anual"
            description="Volume classificado e faturamento por mês"
            className="dash-wide"
            action={
              <div className="chart-legend-inline">
                <span><i style={{ background: '#e9a05f' }} />Produção (t)</span>
                <span><i style={{ background: 'var(--accent)' }} />Faturamento (R$)</span>
              </div>
            }
          >
            <AreaChart
              labels={SERIE_ANUAL.map((s) => s.mes)}
              series={[
                { nome: 'Produção', valores: SERIE_ANUAL.map((s) => s.producao), cor: '#e9a05f' },
                { nome: 'Faturamento', valores: SERIE_ANUAL.map((s) => s.faturamento), cor: 'var(--accent)' },
              ]}
              ariaLabel="Gráfico de produção e faturamento mensal"
              formatValue={(v) => formatCompacto(v)}
              altura={240}
            />
          </ChartCard>
        )}

        {visivel('ranking') && (
          <ChartCard title="Ranking de Produção" description="Volume acumulado por cliente no ano" className="dash-tall">
            <BarChartH
              itens={RANKING_PRODUCAO.map((r, i) => ({ rotulo: r.cliente, valor: r.volume, destaque: i === 0 }))}
              ariaLabel="Ranking de produção por cliente"
              formatValue={(v) => formatCompacto(v)}
              cor="#5fb0e5"
            />
          </ChartCard>
        )}

        {visivel('faturamento') && (
          <ChartCard title="Faturamento" description="Pendências financeiras e volume não faturado" className="dash-wide">
            <div className="faturamento-grid">
              {FATURAMENTO_INDICADORES.map((ind) => (
                <div key={ind.rotulo} className="faturamento-item">
                  <span className="faturamento-label">{ind.rotulo}</span>
                  <strong className={`faturamento-valor tom-${ind.tom}`}>
                    {ind.formato === 'moeda' ? formatMoeda(ind.valor) : `${formatTon(ind.valor)} t`}
                  </strong>
                </div>
              ))}
            </div>
          </ChartCard>
        )}

        {visivel('ordem-servico') && (
          <ChartCard title="Ordem de Serviço" description="Volume de OS em aberto">
            <div className="kpi-duo">
              <div className="kpi-duo-item">
                <span>Total abertas</span>
                <strong className="text-accent">{ORDEM_SERVICO_RESUMO.totalAbertas}</strong>
              </div>
              <div className="kpi-duo-item">
                <span>Média por dia</span>
                <strong>{formatTon(ORDEM_SERVICO_RESUMO.mediaPorDia)}</strong>
              </div>
            </div>
          </ChartCard>
        )}

        {visivel('contas') && (
          <ChartCard title="Contas a Pagar / Receber" description="Posição consolidada do período">
            <div className="kpi-duo">
              <div className="kpi-duo-item">
                <span>Total de contas</span>
                <strong>{CONTAS_RESUMO.totalContas}</strong>
              </div>
              <div className="kpi-duo-item">
                <span>Valor total</span>
                <strong className="text-accent">{formatMoeda(CONTAS_RESUMO.valorTotal)}</strong>
              </div>
            </div>
          </ChartCard>
        )}
      </div>

      {ativos.length === 0 && (
        <div className="dashboards-empty">
          <BarChart3 size={30} className="text-muted" />
          <h3>Nenhum widget ativo</h3>
          <p>Use o botão <strong>Widgets</strong> para escolher os indicadores que deseja acompanhar.</p>
          <Button variant="secondary" size="sm" onClick={() => setAtivos(TODOS)}>Restaurar todos</Button>
        </div>
      )}
    </div>
  );
}
