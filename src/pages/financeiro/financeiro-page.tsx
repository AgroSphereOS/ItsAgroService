import { Link } from 'react-router-dom';
import { CreditCard, FileChartColumn, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { AreaChart, BarChartH, ChartCard, DonutChart } from '../../components/charts/charts';
import { DataTable } from '../../components/ui/data-table/data-table';
import { LiveBadge } from '../../components/ui/live-badge';
import { PageHeading } from '../../components/ui/page-heading';
import { useAdministracao } from '../../providers/administracao-provider';
import { usoRealtime } from '../../hooks/use-live-status';
import { useSyncStatus } from '../../services/realtime-sync';
import { formatBRL, type ContaBancariaRecord, type GrupoContaPagar } from '../../data/administracao-data';
import { COR_GRUPO_PAGAR, FLUXO_PREVISTO } from '../../data/financeiro-hub-data';
import { formatCompacto } from '../../data/gestao-data';
import type { ColumnDef } from '../../types/data-grid';
import { cn } from '../../utils/cn';

const GRUPOS: GrupoContaPagar[] = ['RH', 'Administrativo', 'Caixa Operacional', 'Jurídico', 'Adiantamentos'];

export default function FinanceiroPage() {
  const { contasBancarias, cartoes, rubricas, saldoConsolidado } = useAdministracao();

  const saldoPositivo = contasBancarias.filter((c) => c.saldo >= 0).reduce((acc, c) => acc + c.saldo, 0);
  const saldoNegativo = contasBancarias.filter((c) => c.saldo < 0).reduce((acc, c) => acc + c.saldo, 0);
  const cartoesAtivos = cartoes.filter((c) => c.ativo);
  const limiteAtivo = cartoesAtivos.reduce((acc, c) => acc + c.limiteMensal, 0);
  const { sincronizadoEm, contexto } = usoRealtime();
  const syncStatus = useSyncStatus();

  const resultadoPrevisto = FLUXO_PREVISTO.reduce((acc, m) => acc + (m.entradas - m.saidas), 0);
  const saldoFinalPrevisto = saldoConsolidado + resultadoPrevisto;

  const colunasContas: ColumnDef<ContaBancariaRecord>[] = [
    {
      key: 'identificacao', header: 'Conta',
      render: (r) => <strong className="treasury-account-name">{r.identificacao}</strong>,
    },
    { key: 'bancoNome', header: 'Banco', render: (r) => <span className="text-xs text-secondary">{r.bancoNome}</span> },
    {
      key: 'saldo', header: 'Saldo', width: '150px', align: 'right',
      render: (r) => <span className={cn('treasury-balance font-mono', r.saldo >= 0 ? 'balance-positive' : 'balance-negative')}>{formatBRL(r.saldo)}</span>,
    },
  ];

  const contagemPorGrupo = GRUPOS.map((grupo) => ({
    rotulo: grupo,
    quantidade: rubricas.filter((r) => r.grupo === grupo).length,
    cor: COR_GRUPO_PAGAR[grupo],
  }));

  return (
    <>
      <PageHeading
        title="Financeiro"
        description="Posição de caixa consolidada, fluxo previsto e compromissos da operação."
        action={
          <div className="page-heading-actions">
            <LiveBadge updated={sincronizadoEm} context={contexto} cloud={syncStatus === 'online' || syncStatus === 'syncing'} />
            <Link to="/relatorios?categoria=Financeiro" className="button button-secondary button-sm"><FileChartColumn size={15} />Consultar relat&oacute;rios</Link>
          </div>
        }
      />

      <div className="fin-kpi-grid">
        <div className="treasury-summary-card is-consolidated">
          <div className="treasury-summary-icon"><Wallet size={18} /></div>
          <div className="treasury-summary-body">
            <span className="treasury-summary-label">Saldo consolidado</span>
            <strong className={saldoConsolidado >= 0 ? 'balance-positive' : 'balance-negative'}>{formatBRL(saldoConsolidado)}</strong>
            <small>{contasBancarias.length} conta(s) na tesouraria</small>
          </div>
        </div>
        <div className="treasury-summary-card">
          <div className="treasury-summary-icon ok"><TrendingUp size={18} /></div>
          <div className="treasury-summary-body">
            <span className="treasury-summary-label">Disponível em contas positivas</span>
            <strong>{formatBRL(saldoPositivo)}</strong>
            <small>{contasBancarias.filter((c) => c.saldo >= 0).length} conta(s)</small>
          </div>
        </div>
        <div className="treasury-summary-card">
          <div className="treasury-summary-icon alert"><TrendingDown size={18} /></div>
          <div className="treasury-summary-body">
            <span className="treasury-summary-label">Em contas negativas</span>
            <strong className={saldoNegativo < 0 ? 'balance-negative' : ''}>{formatBRL(saldoNegativo)}</strong>
            <small>{contasBancarias.filter((c) => c.saldo < 0).length} conta(s) exigem atenção</small>
          </div>
        </div>
        <div className="treasury-summary-card">
          <div className="treasury-summary-icon"><CreditCard size={18} /></div>
          <div className="treasury-summary-body">
            <span className="treasury-summary-label">Limite de cartões ativos</span>
            <strong>{formatBRL(limiteAtivo)}</strong>
            <small>{cartoesAtivos.length} de {cartoes.length} cartão(ões)</small>
          </div>
        </div>
      </div>

      <div className="fin-grid">
        <ChartCard
          title="Fluxo previsto · 12 meses"
          description="Cenário ilustrativo de planejamento. Sem integração com lançamentos reais."
          className="fin-wide"
          action={
            <div className="chart-legend-inline">
              <span><i style={{ background: 'var(--accent)' }} />Entradas</span>
              <span><i style={{ background: '#ee827b' }} />Saídas</span>
            </div>
          }
          footer={
            <p className="fin-footnote">
              Resultado previsto do ano: <strong className={resultadoPrevisto >= 0 ? 'balance-positive' : 'balance-negative'}>{formatBRL(resultadoPrevisto)}</strong>
              {' / '}Saldo final neste cen&aacute;rio: {formatBRL(saldoFinalPrevisto)}.
            </p>
          }
        >
          <AreaChart
            labels={FLUXO_PREVISTO.map((m) => m.mes)}
            series={[
              { nome: 'Entradas', valores: FLUXO_PREVISTO.map((m) => m.entradas), cor: 'var(--accent)' },
              { nome: 'Saídas', valores: FLUXO_PREVISTO.map((m) => m.saidas), cor: '#ee827b' },
            ]}
            ariaLabel="Fluxo previsto de entradas e saídas nos próximos 12 meses"
            formatValue={(v) => formatCompacto(v)}
            altura={230}
          />
        </ChartCard>

        <ChartCard title="Categorias de despesa" description="Quantidade de rubricas por grupo, não valores a pagar">
          <DonutChart
            itens={contagemPorGrupo}
            ariaLabel="Distribuição de rubricas de contas a pagar por grupo"
            centroValor={String(rubricas.length)}
            centroRotulo="rubricas"
          />
        </ChartCard>

        <ChartCard title="Posição por conta" description="Resumo dos saldos cadastrados" className="fin-wide"
          action={<Link to="/financeiro/contas-bancarias" className="text-link">Gerenciar contas</Link>}>
          <DataTable<ContaBancariaRecord>
            columns={colunasContas}
            data={contasBancarias}
            searchPlaceholder="Buscar conta ou banco..."
            searchFields={['identificacao', 'bancoNome']}
            selectable={false}
            defaultPageSize={5}
          />
        </ChartCard>

        <ChartCard title="Limite dos cartões ativos" description="Limites cadastrados para cada cartão"
          action={<Link to="/financeiro/cartoes" className="text-link">Gerenciar cart&otilde;es</Link>}>
          {cartoesAtivos.length > 0 ? (
            <BarChartH
              itens={cartoesAtivos.map((c) => ({ rotulo: `${c.nome} · •••• ${c.finalQuatro}`, valor: c.limiteMensal }))}
              ariaLabel="Limite mensal dos cartões ativos"
              formatValue={(v) => formatCompacto(v)}
              cor="#5fb0e5"
            />
          ) : (
            <p className="fin-empty">Nenhum cart&atilde;o ativo. Use Cart&otilde;es de despesa, nesta mesma &aacute;rea, para cadastrar.</p>
          )}
        </ChartCard>
      </div>

    </>
  );
}
