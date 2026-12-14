import { Clock, FileCheck2, FileWarning, Layers, Link2, Package, RefreshCcw, Timer } from 'lucide-react';
import { BarChartH, ChartCard, ColumnChart } from '../../components/charts/charts';
import { DataTable } from '../../components/ui/data-table/data-table';
import {
  formatTon, type AtendenteIntegraRow,
} from '../../data/gestao-data';
import type { ColumnDef } from '../../types/data-grid';
import { usePainel } from '../../dados/dados';

export function IntegraGestaoPanel() {
  const { ATENDENTES_INTEGRA, CARGAS_POR_COORDENACAO, CARGAS_POR_HORA, CARGAS_POR_SUPERVISAO, INTEGRA_RESUMO } = usePainel();
  const volumeKpis = [
    { rotulo: 'Tons classificadas', valor: `${formatTon(INTEGRA_RESUMO.tonsClassificadas)} t`, destaque: true },
    { rotulo: 'Total de cargas', valor: String(INTEGRA_RESUMO.totalCargas) },
    { rotulo: 'Locais de embarque', valor: String(INTEGRA_RESUMO.locaisEmbarque) },
  ];

  const funilKpis = [
    { rotulo: 'Manifestado', valor: INTEGRA_RESUMO.manifestado, tom: 'positivo', icone: FileCheck2 },
    { rotulo: 'Pendente', valor: INTEGRA_RESUMO.pendente, tom: 'alerta', icone: FileWarning },
    { rotulo: 'Sem documento', valor: INTEGRA_RESUMO.semDocumento, tom: 'critico', icone: FileWarning },
    { rotulo: 'Com documento', valor: INTEGRA_RESUMO.comDocumento, tom: 'positivo', icone: FileCheck2 },
    { rotulo: 'Com doc. / sem atendente', valor: INTEGRA_RESUMO.comDocSemAtendente, tom: 'alerta', icone: Link2 },
  ];

  const temposKpis = [
    { rotulo: 'Class. / Doc. enviado', valor: INTEGRA_RESUMO.classDocEnviado },
    { rotulo: 'Envio / Troca', valor: INTEGRA_RESUMO.envioTroca },
    { rotulo: 'Vínculo atendente', valor: INTEGRA_RESUMO.vinculoAtendente },
    { rotulo: 'V. atendente / Troca', valor: INTEGRA_RESUMO.vinculoAtendenteTroca },
    { rotulo: 'Tempo de troca', valor: INTEGRA_RESUMO.tempoTroca },
  ];

  const colunasAtendentes: ColumnDef<AtendenteIntegraRow>[] = [
    {
      key: 'atendente', header: 'Atendente',
      render: (r) => (
        <div className="user-cell">
          <div className="user-avatar-tiny">{r.atendente.split(' ').slice(0, 2).map((n) => n[0]).join('')}</div>
          <div className="user-info">
            <span className="user-name">{r.atendente}</span>
            <span className="user-subtext">{r.locaisServico} locais · {r.cargas} cargas</span>
          </div>
        </div>
      ),
    },
    { key: 'classDocEnviado', header: 'Class./Doc. env.', width: '140px', align: 'right', render: (r) => <span className="font-mono text-xs">{r.classDocEnviado}</span> },
    { key: 'envioTroca', header: 'Envio/Troca', width: '130px', align: 'right', render: (r) => <span className="font-mono text-xs">{r.envioTroca}</span> },
    { key: 'vinculoAtendente', header: 'Vín. atend.', width: '130px', align: 'right', render: (r) => <span className="font-mono text-xs">{r.vinculoAtendente}</span> },
    { key: 'vinculoAtendenteTroca', header: 'Vín. atend./Troca', width: '150px', align: 'right', render: (r) => <span className="font-mono text-xs">{r.vinculoAtendenteTroca}</span> },
    {
      key: 'tempoTroca', header: 'T. de troca', width: '130px', align: 'right',
      render: (r) => <strong className="font-mono text-xs text-accent">{r.tempoTroca}</strong>,
    },
  ];

  return (
    <div className="integra-gestao-shell">
      {/* Volume */}
      <div className="integra-volume-row">
        {volumeKpis.map((k) => (
          <div key={k.rotulo} className={`integra-volume-card ${k.destaque ? 'is-destaque' : ''}`}>
            <span>{k.rotulo}</span>
            <strong>{k.valor}</strong>
          </div>
        ))}
      </div>

      {/* Funil documental */}
      <ChartCard
        title="Funil documental das cargas"
        description="Situação dos documentos no fluxo do Módulo Integra"
        action={<span className="foundation-label"><RefreshCcw size={14} /> Período atual</span>}
      >
        <div className="integra-funil-grid">
          {funilKpis.map((k) => (
            <div key={k.rotulo} className={`integra-funil-item tom-${k.tom}`}>
              <k.icone size={16} />
              <strong>{k.valor}</strong>
              <span>{k.rotulo}</span>
            </div>
          ))}
        </div>
      </ChartCard>

      {/* Tempos médios */}
      <ChartCard title="Tempos médios do ciclo" description="Da classificação ao fechamento da troca de notas">
        <div className="integra-tempos-grid">
          {temposKpis.map((k) => (
            <div key={k.rotulo} className="integra-tempo-item">
              <Timer size={14} className="text-accent" />
              <strong>{k.valor}</strong>
              <span>{k.rotulo}</span>
            </div>
          ))}
        </div>
      </ChartCard>

      {/* Distribuições */}
      <div className="integra-charts-grid">
        <ChartCard title="Cargas por hora" description="Concentração de chegada ao longo do dia" className="dash-wide">
          <ColumnChart
            labels={CARGAS_POR_HORA.map((c) => c.hora)}
            valores={CARGAS_POR_HORA.map((c) => c.cargas)}
            ariaLabel="Distribuição de cargas por hora do dia"
            altura={160}
          />
        </ChartCard>

        <ChartCard title="Cargas por coordenação" description="Volume atendido por polo">
          <BarChartH
            itens={CARGAS_POR_COORDENACAO.map((c, i) => ({ rotulo: c.cliente, valor: c.volume, destaque: i === 0 }))}
            ariaLabel="Cargas por coordenação"
          />
        </ChartCard>

        <ChartCard title="Cargas por supervisão" description="Volume atendido por base">
          <BarChartH
            itens={CARGAS_POR_SUPERVISAO.map((c) => ({ rotulo: c.cliente, valor: c.volume }))}
            ariaLabel="Cargas por supervisão"
            cor="#5fb0e5"
          />
        </ChartCard>
      </div>

      {/* Dados por atendente */}
      <ChartCard
        title="Dados por atendente"
        description="Produtividade individual no fluxo documental"
        action={<span className="foundation-label"><Layers size={14} /> {ATENDENTES_INTEGRA.length} atendentes</span>}
      >
        <DataTable<AtendenteIntegraRow>
          columns={colunasAtendentes}
          data={ATENDENTES_INTEGRA}
          searchPlaceholder="Buscar atendente..."
          searchFields={['atendente']}
          selectable={false}
          defaultPageSize={5}
        />
      </ChartCard>

      <p className="local-data-note">
        <Clock size={14} />
        Tempos calculados sobre as cargas do período selecionado. <Package size={14} /> Dados consolidados do Módulo Integra.
      </p>
    </div>
  );
}
