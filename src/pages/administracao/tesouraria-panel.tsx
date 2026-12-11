import { useState, type FormEvent } from 'react';
import { Banknote, Building, Check, Copy, CreditCard, Eye, Hash, Landmark, Plus, Trash2, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { DataTable } from '../../components/ui/data-table/data-table';
import { DetailDrawer } from '../../components/ui/data-table/detail-drawer';
import { Modal } from '../../components/ui/modal';
import { ConfirmDialog } from '../../components/ui/confirm-dialog';
import { useAdministracao } from '../../providers/administracao-provider';
import { useToast } from '../../providers/toast-provider';
import { formatBRL, type ContaBancariaRecord } from '../../data/administracao-data';
import type { ColumnDef } from '../../types/data-grid';
import { PdfExportButton, PdfExportModal, usePdfExport } from '../../components/ui/pdf-export';

const COLUNAS_PDF = [
  { chave: 'identificacao', header: 'Identificação' },
  { chave: 'bancoNome', header: 'Banco' },
  { chave: 'agencia', header: 'Agência' },
  { chave: 'conta', header: 'Conta' },
  { chave: 'tipo', header: 'Tipo' },
  { chave: 'saldo', header: 'Saldo', formato: 'moeda' as const },
];

export function TesourariaPanel() {
  const { contasBancarias, saldoConsolidado, addContaBancaria, removeContasBancarias } = useAdministracao();
  const { toast } = useToast();
  const pdf = usePdfExport<ContaBancariaRecord>();
  const [ordenadas, setOrdenadas] = useState<ContaBancariaRecord[]>([]);
  const [detalhe, setDetalhe] = useState<ContaBancariaRecord | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string[]>([]);

  const [fId, setFId] = useState('');
  const [fBanco, setFBanco] = useState('');
  const [fCod, setFCod] = useState('');
  const [fAg, setFAg] = useState('');
  const [fConta, setFConta] = useState('');
  const [fTipo, setFTipo] = useState<ContaBancariaRecord['tipo']>('Corrente');

  const positivas = contasBancarias.filter((c) => c.saldo >= 0);
  const negativas = contasBancarias.filter((c) => c.saldo < 0);

  const copyDados = (record: ContaBancariaRecord) => {
    const texto = `${record.identificacao} — ${record.bancoNome} (${record.bancoCodigo})\nAgência: ${record.agencia}\nConta: ${record.conta}`;
    navigator.clipboard?.writeText(texto);
    setCopiedId(record.id);
    setTimeout(() => setCopiedId(null), 1800);
    toast({ title: 'Dados copiados', description: `Dados bancários de ${record.identificacao} copiados para a área de transferência.` });
  };

  const consultaCampos: ColumnDef<ContaBancariaRecord>[] = [
    {
      key: 'identificacao', header: 'Identificação',
      render: (r) => <strong className="treasury-account-name">{r.identificacao}</strong>,
    },
    {
      key: 'bancoNome', header: 'Banco',
      render: (r) => (
        <div className="treasury-bank-cell"><Landmark size={14} className="text-muted" />
          <span className="text-xs">{r.bancoNome}</span><code className="bank-code">{r.bancoCodigo}</code></div>
      ),
    },
    { key: 'agencia', header: 'Agência', width: '110px', render: (r) => <span className="font-mono text-xs">{r.agencia}</span> },
    {
      key: 'conta', header: 'Conta', width: '130px',
      render: (r) => <span className="font-mono text-xs">{r.conta}</span>,
    },
    {
      key: 'tipo', header: 'Tipo', width: '120px',
      render: (r) => <span className={`status-pill ${r.tipo === 'Aplicação' ? 'status-pill-blue' : 'status-pill-neutral'}`}>{r.tipo}</span>,
    },
    {
      key: 'saldo', header: 'Saldo', width: '165px', align: 'right',
      render: (r) => (
        <span className={`treasury-balance font-mono ${r.saldo >= 0 ? 'balance-positive' : 'balance-negative'}`}>
          {formatBRL(r.saldo)}
        </span>
      ),
    },
    {
      key: 'acoes', header: '', width: '86px', align: 'right', sortable: false,
      render: (r) => (
        <div className="treasury-row-actions">
          <button type="button" className="table-action-btn" aria-label={`Copiar dados bancários de ${r.identificacao}`}
            onClick={(e) => { e.stopPropagation(); copyDados(r); }}>
            {copiedId === r.id ? <Check size={14} className="text-accent" /> : <Copy size={14} />}
          </button>
          <button type="button" className="table-action-btn" aria-label={`Detalhes da conta ${r.identificacao}`}
            onClick={(e) => { e.stopPropagation(); setDetalhe(r); }}>
            <Eye size={14} />
          </button>
        </div>
      ),
    },
  ];

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!fId.trim() || !fBanco.trim() || !fAg.trim() || !fConta.trim()) return;
    addContaBancaria({
      identificacao: fId.trim().toUpperCase(),
      bancoCodigo: fCod || '—',
      bancoNome: fBanco.trim(),
      agencia: fAg,
      conta: fConta,
      tipo: fTipo,
      saldo: 0,
      moeda: 'BRL',
    });
    setIsAddOpen(false); setFId(''); setFBanco(''); setFCod(''); setFAg(''); setFConta('');
    toast({ title: 'Conta bancária cadastrada', description: 'A nova conta já aparece no consolidado da tesouraria.' });
  };

  return (
    <div className="treasury-panel">
      <div className="treasury-summary-grid">
        <div className="treasury-summary-card is-consolidated">
          <div className="treasury-summary-icon"><Wallet size={18} /></div>
          <div className="treasury-summary-body">
            <span className="treasury-summary-label">Saldo consolidado</span>
            <strong className={saldoConsolidado >= 0 ? 'balance-positive' : 'balance-negative'}>{formatBRL(saldoConsolidado)}</strong>
            <small>{contasBancarias.length} conta(s) registrada(s)</small>
          </div>
        </div>
        <div className="treasury-summary-card">
          <div className="treasury-summary-icon ok"><TrendingUp size={18} /></div>
          <div className="treasury-summary-body">
            <span className="treasury-summary-label">Contas com saldo positivo</span>
            <strong>{positivas.length}</strong>
            <small>{formatBRL(positivas.reduce((a, c) => a + c.saldo, 0))}</small>
          </div>
        </div>
        <div className="treasury-summary-card">
          <div className="treasury-summary-icon alert"><TrendingDown size={18} /></div>
          <div className="treasury-summary-body">
            <span className="treasury-summary-label">Contas com saldo negativo</span>
            <strong>{negativas.length}</strong>
            <small>{formatBRL(negativas.reduce((a, c) => a + c.saldo, 0))}</small>
          </div>
        </div>
        <button type="button" className="treasury-add-cta" onClick={() => setIsAddOpen(true)}>
          <Plus size={17} /><span>Cadastrar conta</span>
        </button>
      </div>

      <div className="pdf-export-row">
        <PdfExportButton
          onClick={() => pdf.preparar({
            titulo: 'Contas bancárias',
            descricao: 'Saldos e dados das contas da tesouraria.',
            categoria: 'Financeiro',
            colunas: COLUNAS_PDF,
            registros: contasBancarias,
            ordenados: ordenadas,
            mapear: (conta) => ({
              identificacao: conta.identificacao,
              bancoNome: conta.bancoNome,
              agencia: conta.agencia,
              conta: conta.conta,
              tipo: conta.tipo,
              saldo: conta.saldo,
            }),
          })}
        />
      </div>

      <DataTable<ContaBancariaRecord>
        columns={consultaCampos}
        data={contasBancarias}
        searchPlaceholder="Buscar identificação, banco, agência ou conta..."
        searchFields={['identificacao', 'bancoNome', 'agencia', 'conta', 'bancoCodigo']}
        dateField="criadaEm"
        dateFieldLabel="Data de cadastro"
        onRowsReady={setOrdenadas}
        onRowClick={(row) => setDetalhe(row)}
        emptyTitle="Nenhuma conta bancária"
        emptyDescription="Cadastre a primeira conta para começar a consolidar a tesouraria."
        bulkActions={(ids) => (
          <Button variant="danger" size="sm" onClick={() => setPendingDelete(ids)}>
            <Trash2 size={14} /> Excluir {ids.length} selecionada(s)
          </Button>
        )}
      />

      <DetailDrawer
        open={detalhe !== null}
        onClose={() => setDetalhe(null)}
        title={detalhe?.identificacao ?? ''}
        subtitle={detalhe?.bancoNome}
        badge={<span className={`status-pill ${detalhe && detalhe.saldo >= 0 ? 'status-pill-accent' : 'status-pill-amber'}`}><Banknote size={12} />{detalhe && detalhe.saldo >= 0 ? 'Disponível' : 'Atenção: saldo negativo'}</span>}
        sections={detalhe ? [
          {
            title: 'Dados Bancários',
            fields: [
              { label: 'Banco', value: detalhe.bancoNome, icon: Landmark },
              { label: 'Código FEBRABAN', value: detalhe.bancoCodigo, icon: Hash, copyable: true },
              { label: 'Agência', value: detalhe.agencia, icon: Building, copyable: true },
              { label: 'Conta', value: detalhe.conta, icon: CreditCard, copyable: true },
            ],
          },
          {
            title: 'Posição Financeira',
            fields: [
              { label: 'Tipo de Conta', value: detalhe.tipo, icon: Wallet },
              { label: 'Saldo Atual', value: formatBRL(detalhe.saldo), icon: Banknote },
              { label: 'Moeda', value: 'Real (BRL)', icon: CreditCard },
            ],
          },
        ] : []}
        actions={<Button variant="secondary" size="sm" onClick={() => detalhe && copyDados(detalhe)}><Copy size={14} /> Copiar dados da conta</Button>}
      />

      <Modal open={isAddOpen} onClose={() => setIsAddOpen(false)} title="Cadastrar conta bancária"
        description="Inclua uma conta para consolidar a tesouraria da IT'S AgroService."
        footer={<><Button variant="secondary" onClick={() => setIsAddOpen(false)}>Cancelar</Button><Button type="submit" form="nova-conta-form">Salvar conta</Button></>}>
        <form id="nova-conta-form" onSubmit={handleAdd} className="generic-form">
          <div className="form-group"><label htmlFor="tid">Identificação da conta</label>
            <input id="tid" data-autofocus placeholder="Ex: BTG SAFRA, ITAÚ OPERACIONAL" value={fId} onChange={(e) => setFId(e.target.value)} required /></div>
          <div className="form-row">
            <div className="form-group"><label htmlFor="tbanco">Banco</label>
              <input id="tbanco" placeholder="Banco BTG Pactual S.A." value={fBanco} onChange={(e) => setFBanco(e.target.value)} required /></div>
            <div className="form-group"><label htmlFor="tcod">Código (FEBRABAN)</label>
              <input id="tcod" placeholder="208" maxLength={4} value={fCod} onChange={(e) => setFCod(e.target.value)} /></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label htmlFor="tag">Agência</label>
              <input id="tag" placeholder="0050" value={fAg} onChange={(e) => setFAg(e.target.value)} required /></div>
            <div className="form-group"><label htmlFor="tconta">Conta</label>
              <input id="tconta" placeholder="00000-0" value={fConta} onChange={(e) => setFConta(e.target.value)} required /></div>
          </div>
          <div className="form-group"><label htmlFor="ttipo">Tipo da conta</label>
            <select id="ttipo" value={fTipo} onChange={(e) => setFTipo(e.target.value as ContaBancariaRecord['tipo'])}>
              <option value="Corrente">Conta corrente</option>
              <option value="Aplicação">Aplicação / Caixinha</option>
              <option value="Cartão Pré-pago">Cartão pré-pago corporativo</option>
            </select></div>
        </form>
      </Modal>

      <ConfirmDialog
        open={pendingDelete.length > 0}
        onClose={() => setPendingDelete([])}
        title="Excluir contas selecionadas?"
        description={`As ${pendingDelete.length} conta(s) selecionada(s) sairão do cadastro local e do consolidado de tesouraria.`}
        confirmLabel="Excluir contas"
        destructive
        onConfirm={() => { removeContasBancarias(pendingDelete); setPendingDelete([]); }}
      />
      <PdfExportModal hook={pdf} titulo="Contas bancárias" onClose={pdf.fechar} />
    </div>
  );
}
