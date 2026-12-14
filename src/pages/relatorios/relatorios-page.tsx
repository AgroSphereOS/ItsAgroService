import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, FileSpreadsheet, FileText, RotateCw, Search, X } from 'lucide-react';
import { gerarPdf, nomeArquivoPdf, type PdfOrientacao } from '../../utils/pdf-report';
import { Button } from '../../components/ui/button';
import { DataTable } from '../../components/ui/data-table/data-table';
import { EmptyState } from '../../components/ui/states';
import { PdfPreview } from '../../components/ui/pdf-preview';
import { PageHeading } from '../../components/ui/page-heading';
import { usePersistentState } from '../../hooks/use-persistent-state';
import { useAdministracao } from '../../providers/administracao-provider';
import { useAuditLog } from '../../providers/audit-log-provider';
import { useOperacao } from '../../providers/operacao-provider';
import { useToast } from '../../providers/toast-provider';
import { CLIENT_NAME, DEVELOPER_NAME } from '../../config/navigation';
import { useWorkspace } from '../../providers/workspace-provider';
import {
  CATEGORIAS_RELATORIO, construirCatalogo, formatarValorCsv, formatarValorTela,
  type CategoriaRelatorio, type LinhaRelatorio, type RelatorioDef,
} from '../../data/relatorios-catalog';
import { normalizeSearch } from '../../utils/search';
import type { ColumnDef } from '../../types/data-grid';
import { cn } from '../../utils/cn';
import { useAcesso } from '../../providers/auth-provider';
import { podeVerRelatorio } from '../../config/access';
import { qtd } from '../../utils/plural';
import { usePainel } from '../../dados/dados';

interface ExportacaoRegistro {
  id: string;
  reportId: string;
  titulo: string;
  linhas: number;
  dataHora: string;
}

const isExportacoes = (v: unknown): v is ExportacaoRegistro[] => Array.isArray(v) && v.every((item: unknown) => {
  if (!item || typeof item !== 'object') return false;
  const r = item as Partial<ExportacaoRegistro>;
  return typeof r.id === 'string' && typeof r.reportId === 'string' && typeof r.titulo === 'string'
    && typeof r.linhas === 'number' && typeof r.dataHora === 'string' && Number.isFinite(Date.parse(r.dataHora));
});

/* ----------------------------- CSV ----------------------------- */

function celulaCsv(valor: string): string {
  const safe = /^[=+@\t\r]|^-\D/.test(valor) ? `'${valor}` : valor;
  return /[;"\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

function baixarCsv(relatorio: RelatorioDef, linhas: LinhaRelatorio[]): { nomeArquivo: string } {
  const cabecalho = relatorio.colunas.map((c) => celulaCsv(c.header));
  const corpo = linhas.map((linha) => relatorio.colunas.map((c) => {
    const valor = linha[c.key];
    return celulaCsv(valor === undefined ? '' : formatarValorCsv(valor));
  }));
  // BOM + separador ";" + CRLF: formato que o Excel e o Google Sheets abrem direto em pt-BR.
  const conteudo = `\uFEFF${[cabecalho, ...corpo].map((l) => l.join(';')).join('\r\n')}`;
  const data = new Date().toISOString().slice(0, 10);
  const nomeArquivo = `${relatorio.id}_${data}.csv`;

  const blob = new Blob([conteudo], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { nomeArquivo };
}

/* --------------------------- PÁGINA ---------------------------- */

export default function RelatoriosPage() {
  const admin = useAdministracao();
  const operacao = useOperacao();
  const { addLog, logs } = useAuditLog();
  const { toast } = useToast();
  const { preferences } = useWorkspace();

  const [params, setParams] = useSearchParams();
  const categoria: CategoriaRelatorio | 'Todos' = CATEGORIAS_RELATORIO.find((item) => normalizeSearch(item) === normalizeSearch(params.get('categoria') ?? '')) ?? 'Todos';
  const busca = params.get('q') ?? '';
  const selecionadoId = params.get('relatorio') ?? '';
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [pdfAberto, setPdfAberto] = useState(false);
  const [urlPdf, setUrlPdf] = useState<string | null>(null);
  const [pdfInfo, setPdfInfo] = useState({ paginas: 0, registros: 0 });
  const [orientacao, setOrientacao] = useState<PdfOrientacao>('retrato');
  const [linhasOrdenadas, setLinhasOrdenadas] = useState<LinhaRelatorio[]>([]);
  const setCategoria = (value: CategoriaRelatorio | 'Todos') => {
    const next = new URLSearchParams(params);
    if (value === 'Todos') next.delete('categoria'); else next.set('categoria', value);
    next.delete('relatorio');
    setParams(next);
  };
  const setBusca = (value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set('q', value); else next.delete('q');
    setParams(next, { replace: true });
  };
  const setSelecionadoId = (value: string) => {
    const next = new URLSearchParams(params);
    next.set('relatorio', value);
    setParams(next);
  };
  const [exportacoes, setExportacoes] = usePersistentState<ExportacaoRegistro[]>(
    'agrosphere.relatorios.exportacoes', () => [], isExportacoes,
  );

  const { perfil, escopoCliente } = useAcesso();
  const painel = usePainel();
  const catalogoCompleto = useMemo(() => construirCatalogo({
    contas: admin.contasBancarias,
    cartoes: admin.cartoes,
    rubricas: admin.rubricas,
    metas: admin.metas,
    tags: operacao.tagsPedagio,
    locais: operacao.locaisServico,
    logs,
    painel,
  }), [painel, admin.contasBancarias, admin.cartoes, admin.rubricas, admin.metas, operacao.tagsPedagio, operacao.locaisServico, logs]);

  // Só os relatórios do perfil; para o cliente, só as linhas da própria empresa.
  const catalogo = useMemo(() => catalogoCompleto
    .filter((r) => podeVerRelatorio(perfil, r.id))
    .map((r) => (escopoCliente && r.colunas.some((c) => c.key === 'cliente')
      ? { ...r, gerar: () => r.gerar().filter((linha) => escopoCliente(String(linha.cliente ?? ''))) }
      : r)), [catalogoCompleto, perfil, escopoCliente]);

  const relatoriosFiltrados = useMemo(() => {
    const q = normalizeSearch(busca);
    return catalogo.filter((r) =>
      (categoria === 'Todos' || r.categoria === categoria)
      && (!q || normalizeSearch(`${r.titulo} ${r.descricao} ${r.categoria}`).includes(q)));
  }, [catalogo, categoria, busca]);

  const relatorio = catalogo.find((r) => r.id === selecionadoId && (categoria === 'Todos' || r.categoria === categoria))
    ?? catalogo.find((r) => categoria === 'Todos' || r.categoria === categoria) ?? catalogo[0];
  const linhas = useMemo(() => relatorio.gerar(), [relatorio, refreshVersion]);

  const colunas: ColumnDef<LinhaRelatorio>[] = relatorio.colunas.map((c) => ({
    key: c.key,
    header: c.header,
    align: c.formato && c.formato !== 'texto' ? 'right' : 'left',
    render: (row) => {
      const valor = row[c.key];
      if (valor === undefined) return <span className="text-muted">—</span>;
      return <span className={cn('text-xs', c.formato && c.formato !== 'texto' && 'font-mono')}>{formatarValorTela(valor, c.formato)}</span>;
    },
  }));

  const exportar = (rel: RelatorioDef) => {
    const dados = rel.gerar();
    if (!dados.length) {
      toast({ title: 'Nada para exportar', description: 'Este relatório não possui registros no momento.', kind: 'warning' });
      return;
    }
    const { nomeArquivo } = baixarCsv(rel, dados);
    const registro: ExportacaoRegistro = {
      id: crypto.randomUUID(), reportId: rel.id, titulo: rel.titulo, linhas: dados.length, dataHora: new Date().toISOString(),
    };
    setExportacoes((c) => [registro, ...c].slice(0, 12));
    addLog({ acao: 'Relatório exportado', modulo: 'Relatórios', descricao: `${rel.titulo} — ${qtd(dados.length, 'linha')} em CSV (${nomeArquivo}).`, tipo: 'exportacao' });
    toast({ title: 'Relatório exportado', description: `${qtd(dados.length, 'linha')} salvas em ${nomeArquivo}.` });
  };

  const exportarPdf = (direcao: PdfOrientacao = 'retrato') => {
    if (!linhas.length) {
      toast({ title: 'Nada para exportar', description: 'Este relatório não possui registros no momento.', kind: 'warning' });
      return;
    }
    const colunasPdf = relatorio.colunas.map((coluna) => ({
      chave: coluna.key, header: coluna.header, formato: coluna.formato,
    }));
    // Usa a ordenação e os filtros aplicados na tabela, não a ordem original.
    const fonte = linhasOrdenadas.length === linhas.length ? linhasOrdenadas : linhas;
    const linhasPdf = fonte.map((linha) => {
      const registro: Record<string, string | number> = {};
      relatorio.colunas.forEach((coluna) => { registro[coluna.header] = linha[coluna.key] ?? '-'; });
      return registro;
    });
    const { blob, paginas } = gerarPdf({
      titulo: relatorio.titulo,
      descricao: relatorio.descricao,
      categoria: relatorio.categoria,
      colunas: colunasPdf,
      linhas: linhasPdf,
      orientacao: direcao,
      metadados: {
        empresa: preferences.workspaceName || CLIENT_NAME,
        desenvolvedor: DEVELOPER_NAME,
        usuario: preferences.workspaceName || CLIENT_NAME,
        geradoEm: new Date(),
      },
    });
    if (urlPdf) URL.revokeObjectURL(urlPdf);
    const url = URL.createObjectURL(blob);
    setUrlPdf(url);
    setPdfInfo({ paginas, registros: linhas.length });
    setOrientacao(direcao);
    setPdfAberto(true);
  };

  const baixarPdf = () => {
    if (!urlPdf) return;
    const link = document.createElement('a');
    link.href = urlPdf;
    link.download = nomeArquivoPdf(relatorio.titulo);
    document.body.appendChild(link);
    link.click();
    link.remove();
    addLog({
      acao: 'Relatório exportado em PDF', modulo: 'Relatórios',
      descricao: `${relatorio.titulo} — ${qtd(pdfInfo.registros, 'linha')}, ${qtd(pdfInfo.paginas, 'página')}.`,
      tipo: 'exportacao',
    });
    toast({ title: 'PDF baixado', description: `${qtd(pdfInfo.paginas, 'página')} com ${qtd(pdfInfo.registros, 'registro')}.` });
  };

  const contagemCategoria = (c: CategoriaRelatorio | 'Todos') =>
    c === 'Todos' ? catalogo.length : catalogo.filter((r) => r.categoria === c).length;

  return (
    <>
      <PageHeading
        title="Relatórios"
        description="Escolha um relatório, confira os dados e exporte."
        action={<span className="foundation-label"><FileSpreadsheet size={15} />{catalogo.length} relatórios disponíveis</span>}
      />

      <div className="relatorios-layout">
        <aside className="relatorios-aside" aria-label="Catálogo de relatórios">
          <div className="search-input relatorios-search">
            <Search size={16} />
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar relatório..." aria-label="Buscar relatório" />
            {busca && (
              <button type="button" className="clear-search-btn" onClick={() => setBusca('')} aria-label="Limpar busca">
                <X size={14} />
              </button>
            )}
          </div>

          <div className="relatorios-categorias" role="group" aria-label="Filtrar por categoria">
            {(['Todos', ...CATEGORIAS_RELATORIO] as const).filter((c) => contagemCategoria(c) > 0).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={categoria === c}
                className={cn('filter-chip', categoria === c && 'filter-chip-selected')}
                onClick={() => setCategoria(c)}
              >
                {c}<span className="filter-chip-count">{contagemCategoria(c)}</span>
              </button>
            ))}
          </div>

          <ul className="relatorios-lista">
            {relatoriosFiltrados.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  aria-pressed={r.id === relatorio.id}
                  className={cn('relatorio-card', r.id === relatorio.id && 'is-active')}
                  onClick={() => setSelecionadoId(r.id)}
                >
                  <span className="relatorio-card-icon"><r.icone size={17} strokeWidth={1.7} /></span>
                  <span className="relatorio-card-body">
                    <strong>{r.titulo}</strong>
                    <small>{r.descricao}</small>
                    <span className="relatorio-card-meta">{r.categoria} · {r.colunas.length} colunas</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {relatoriosFiltrados.length === 0 && (
            <EmptyState title="Nenhum relatório encontrado" description="Tente outro termo ou limpe o filtro de categoria." />
          )}
        </aside>

        <section className="relatorio-preview" aria-labelledby="relatorio-titulo">
          <header className="relatorio-preview-head">
            <div className="relatorio-preview-text">
              <div className="relatorio-badges">
                <span className="status-pill status-pill-accent">{relatorio.categoria}</span>
                <span className="count-pill">{qtd(linhas.length, 'registro')}</span>
              </div>
              <h2 id="relatorio-titulo">{relatorio.titulo}</h2>
              <p>{relatorio.descricao}</p>
            </div>
            <div className="relatorio-preview-actions">
              <Button variant="secondary" size="sm" onClick={() => setRefreshVersion((value) => value + 1)} aria-label="Atualizar dados do relatório">
                <RotateCw size={14} /> Atualizar
              </Button>
              <Button size="sm" onClick={() => exportar(relatorio)} disabled={linhas.length === 0}>
                <Download size={15} /> Exportar CSV
              </Button>
              <Button size="sm" onClick={() => exportarPdf(orientacao)} disabled={linhas.length === 0}>
                <FileText size={15} /> Visualizar PDF
              </Button>
            </div>
          </header>

          <DataTable<LinhaRelatorio>
            key={relatorio.id}
            columns={colunas}
            data={linhas}
            searchPlaceholder={`Filtrar em ${relatorio.titulo.toLowerCase()}...`}
            onRowsReady={setLinhasOrdenadas}
            selectable={false}
            defaultPageSize={10}
            emptyTitle="Sem registros"
            emptyDescription="Este relatório ainda não possui dados cadastrados."
          />

          <div className="relatorio-historico">
            <div className="relatorio-historico-head">
              <h3>Exportações recentes</h3>
              {exportacoes.length > 0 && (
                <button type="button" className="text-link" onClick={() => setExportacoes([])}>Limpar lista</button>
              )}
            </div>
            {exportacoes.length === 0 ? (
              <p className="relatorio-historico-vazio">Nenhuma exporta&ccedil;&atilde;o ainda. Voc&ecirc; poder&aacute; gerar novamente cada consulta com os dados atuais.</p>
            ) : (
              <ul className="relatorio-historico-lista">
                {exportacoes.slice(0, 6).map((e) => (
                  <li key={e.id}>
                    <span className="relatorio-historico-icon"><FileSpreadsheet size={14} /></span>
                    <span className="relatorio-historico-body">
                      <strong>{e.titulo}</strong>
                      <small>{new Date(e.dataHora).toLocaleString('pt-BR')} · {qtd(e.linhas, 'linha')}</small>
                    </span>
                    <Button variant="ghost" size="sm" onClick={() => {
                      const rel = catalogo.find((r) => r.id === e.reportId);
                      if (rel) exportar(rel);
                    }}>
                      <Download size={14} /> Gerar novamente
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <PdfPreview
        open={pdfAberto}
        onClose={() => setPdfAberto(false)}
        blobUrl={urlPdf}
        titulo={relatorio.titulo}
        nomeArquivo={nomeArquivoPdf(relatorio.titulo)}
        paginas={pdfInfo.paginas}
        registros={pdfInfo.registros}
        orientacao={orientacao}
        onOrientacao={(nova) => exportarPdf(nova)}
        onDownload={baixarPdf}
      />
    </>
  );
}
