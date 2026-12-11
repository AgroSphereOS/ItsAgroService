import { useState } from 'react';
import { usePersistentState } from '../../hooks/use-persistent-state';
import { isBanks, isSuppliers } from '../../data/cadastros-validation';
import { findDuplicateDocument, formatDocument } from '../../utils/document-validation';
import {
  Banknote,
  Building,
  CheckCircle2,
  CreditCard,
  DollarSign,
  FileCheck,
  FileSpreadsheet,
  FileText,
  Mail,
  MapPin,
  Phone,
  Plus,
  Receipt,
  Scale,
  ShieldCheck,
  Truck,
  Wallet
} from 'lucide-react';
import { PageHeading } from '../../components/ui/page-heading';
import { Button } from '../../components/ui/button';
import { DataTable } from '../../components/ui/data-table/data-table';
import { DualPanel } from '../../components/ui/data-table/dual-panel';
import { DetailDrawer } from '../../components/ui/data-table/detail-drawer';
import { Modal } from '../../components/ui/modal';
import { useToast } from '../../providers/toast-provider';
import {
  INITIAL_BANCOS,
  INITIAL_FORNECEDORES,
  INITIAL_CATEGORIAS_DESPESA,
  INITIAL_TIPOS_DOCUMENTO_CAIXA,
  INITIAL_TIPOS_DESPESAS_CAIXA,
  type BancoRecord,
  type FornecedorRecord,
  type CategoriaDespesaRecord,
  type TipoDocumentoCaixaRecord,
  type TipoDespesaCaixaRecord
} from '../../data/cadastros-data';
import type { ColumnDef } from '../../types/data-grid';

type FinanceiroTab = 'bancos' | 'fornecedores' | 'caixa';

export default function FinanceiroCadastrosPage({ view = 'bancos' }: { view?: FinanceiroTab }) {
  const tab = view;
  const [bancos, setBancos] = usePersistentState<BancoRecord[]>('agrosphere.cadastros.bancos', INITIAL_BANCOS, isBanks);
  const [fornecedores, setFornecedores] = usePersistentState<FornecedorRecord[]>('agrosphere.cadastros.fornecedores', INITIAL_FORNECEDORES, isSuppliers);
  const [categoriasDespesa] = useState<CategoriaDespesaRecord[]>(INITIAL_CATEGORIAS_DESPESA);
  const [tiposDoc] = useState<TipoDocumentoCaixaRecord[]>(INITIAL_TIPOS_DOCUMENTO_CAIXA);
  const [tiposDespesa] = useState<TipoDespesaCaixaRecord[]>(INITIAL_TIPOS_DESPESAS_CAIXA);

  const [selectedFornecedor, setSelectedFornecedor] = useState<FornecedorRecord | null>(null);

  // Modals
  const [isAddBancoModal, setIsAddBancoModal] = useState(false);
  const [isAddFornecedorModal, setIsAddFornecedorModal] = useState(false);
  const [newBancoNum, setNewBancoNum] = useState('');
  const [newBancoNome, setNewBancoNome] = useState('');

  const [newFornecedorNome, setNewFornecedorNome] = useState('');
  const [newFornecedorCnpj, setNewFornecedorCnpj] = useState('');
  const [newFornecedorCat, setNewFornecedorCat] = useState('HOSPEDAGEM');
  const [newFornecedorEmail, setNewFornecedorEmail] = useState('');
  const [newFornecedorTel, setNewFornecedorTel] = useState('');
  const [newFornecedorCidade, setNewFornecedorCidade] = useState('SORRISO');
  const [newFornecedorUf, setNewFornecedorUf] = useState('MT');

  const { toast } = useToast();

  const handleAddBanco = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBancoNum.trim() || !newBancoNome.trim()) return;
    const newB: BancoRecord = {
      id: crypto.randomUUID(),
      numero: newBancoNum.padStart(3, '0'),
      nome: newBancoNome.trim(),
      nomeCompleto: `${newBancoNum.padStart(3, '0')} - ${newBancoNome.trim()}`,
      status: 'Operando',
      contasVinculadas: 0
    };
    setBancos([newB, ...bancos]);
    setIsAddBancoModal(false);
    setNewBancoNum('');
    setNewBancoNome('');
    toast({ title: 'Banco cadastrado', description: `${newB.nomeCompleto} adicionado ao cadastro.` });
  };

  const handleAddFornecedor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFornecedorNome.trim()) return;
    const duplicado = findDuplicateDocument({ items: fornecedores, field: 'cnpj', value: newFornecedorCnpj, label: 'CNPJ' });
    if (duplicado) { toast({ title: 'Atenção', description: duplicado, kind: 'warning' }); return; }
    const newF: FornecedorRecord = {
      id: crypto.randomUUID(),
      nome: newFornecedorNome.trim().toUpperCase(),
      cnpj: newFornecedorCnpj.trim() || '00.000.000/0001-00',
      email: newFornecedorEmail.trim() || 'contato@fornecedor.com.br',
      telefone: newFornecedorTel.trim() || '(66) 3500-0000',
      categoria: newFornecedorCat,
      status: 'Homologado',
      cidade: newFornecedorCidade,
      uf: newFornecedorUf
    };
    setFornecedores([newF, ...fornecedores]);
    setIsAddFornecedorModal(false);
    setNewFornecedorNome('');
    setNewFornecedorCnpj('');
    toast({ title: 'Fornecedor homologado', description: `${newF.nome} cadastrado com sucesso.` });
  };

  /* Columns definitions */
  const bancoColumns: ColumnDef<BancoRecord>[] = [
    {
      key: 'numero',
      header: 'Cód. FEBRABAN',
      width: '140px',
      render: (row) => <span className="id-badge font-mono font-medium">#{row.numero}</span>
    },
    {
      key: 'nome',
      header: 'Instituição Bancária',
      render: (row) => (
        <div className="flex items-center gap-2">
          <Building size={15} className="text-muted" />
          <strong className="text-text font-medium text-xs">{row.nome}</strong>
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status Operacional',
      width: '160px',
      render: (row) => (
        <span className="status-pill status-pill-accent">
          <CheckCircle2 size={12} />
          {row.status}
        </span>
      )
    },
    {
      key: 'contasVinculadas',
      header: 'Contas Vinculadas',
      width: '160px',
      render: (row) => (
        <span className="count-pill">
          <Wallet size={12} />
          {row.contasVinculadas} contas ativas
        </span>
      )
    }
  ];

  const fornecedorColumns: ColumnDef<FornecedorRecord>[] = [
    {
      key: 'nome',
      header: 'Razão Social / Nome',
      render: (row) => (
        <div className="flex flex-col">
          <strong className="text-text font-medium text-xs">{row.nome}</strong>
          <span className="text-[11px] text-muted font-mono">{row.cnpj}</span>
        </div>
      )
    },
    {
      key: 'categoria',
      header: 'Categoria',
      width: '190px',
      render: (row) => (
        <span className="status-pill status-pill-neutral">
          <TagIcon />
          {row.categoria}
        </span>
      )
    },
    {
      key: 'cidade',
      header: 'Localização',
      width: '150px',
      render: (row) => (
        <span className="text-xs text-secondary">
          {row.cidade} - {row.uf}
        </span>
      )
    }
  ];

  const categoriaDespesaColumns: ColumnDef<CategoriaDespesaRecord>[] = [
    {
      key: 'nome',
      header: 'Nome da Categoria',
      render: (row) => (
        <div className="flex flex-col">
          <strong className="text-text font-medium text-xs">{row.nome}</strong>
          <span className="text-[11px] text-muted">{row.descricao}</span>
        </div>
      )
    },
    {
      key: 'totalFornecedores',
      header: 'Homologados',
      width: '120px',
      render: (row) => (
        <span className="count-pill">
          <Truck size={12} />
          {row.totalFornecedores} empresas
        </span>
      )
    }
  ];

  const tipoDocColumns: ColumnDef<TipoDocumentoCaixaRecord>[] = [
    {
      key: 'nome',
      header: 'Tipo de Documento Fiscal',
      render: (row) => (
        <div className="flex items-center gap-2">
          <Receipt size={14} className="text-muted" />
          <strong className="text-text font-medium text-xs">{row.nome}</strong>
        </div>
      )
    },
    {
      key: 'exigeXml',
      header: 'Exige XML',
      width: '120px',
      render: (row) => (
        <span className={`status-pill ${row.exigeXml ? 'status-pill-accent' : 'status-pill-neutral'}`}>
          {row.exigeXml ? 'Obrigatório' : 'Dispensado'}
        </span>
      )
    },
    {
      key: 'prazoEnvioHoras',
      header: 'Prazo Limite',
      width: '120px',
      render: (row) => <span className="text-xs font-mono text-secondary">{row.prazoEnvioHoras}h</span>
    }
  ];

  const tipoDespesaColumns: ColumnDef<TipoDespesaCaixaRecord>[] = [
    {
      key: 'nome',
      header: 'Rubrica de Despesa',
      render: (row) => (
        <div className="flex flex-col">
          <strong className="text-text font-medium text-xs">{row.nome}</strong>
          <span className="text-[11px] text-muted">{row.categoria}</span>
        </div>
      )
    },
    {
      key: 'maximoAceito',
      header: 'Teto / Limite Operacional',
      width: '180px',
      render: (row) => (
        <span className="status-pill status-pill-blue font-mono font-medium">
          <Scale size={11} />
          {row.maximoAceito}
        </span>
      )
    },
    {
      key: 'necessitaAprovacao',
      header: 'Alçada',
      width: '140px',
      render: (row) => (
        <span className={`status-pill ${row.necessitaAprovacao ? 'status-pill-amber' : 'status-pill-neutral'}`}>
          {row.necessitaAprovacao ? 'Exige Gestor' : 'Direto'}
        </span>
      )
    }
  ];

  return (
    <>
      <PageHeading
        title="Cadastros Financeiros Base"
        description="Gestão de rede bancária, fornecedores homologados e parâmetros do caixa operacional."
        action={
          <div className="flex items-center gap-2">
            {tab === 'bancos' && (
              <Button onClick={() => setIsAddBancoModal(true)}>
                <Plus size={16} /> Novo Banco
              </Button>
            )}
            {tab === 'fornecedores' && (
              <Button onClick={() => setIsAddFornecedorModal(true)}>
                <Plus size={16} /> Novo Fornecedor
              </Button>
            )}
            {tab === 'caixa' && (
              <Button
                variant="secondary"
                onClick={() => {
                  toast({
                    title: 'Política Operacional Vigente',
                    description: 'Despesas com teto extrapolado são direcionadas para o auditor da base.',
                    kind: 'info'
                  });
                }}
              >
                <ShieldCheck size={16} /> Ver Diretriz de Caixa
              </Button>
            )}
          </div>
        }
      />

      {tab === 'bancos' && (
        <DataTable<BancoRecord>
          columns={bancoColumns}
          data={bancos}
          onDelete={(ids) => setBancos((current) => current.filter((row) => !ids.includes(row.id)))}
          searchPlaceholder="Buscar banco por nome ou código FEBRABAN..."
          searchFields={['numero', 'nome']}
          onRefresh={() => {
            toast({ title: 'Lista atualizada', description: 'Cadastros bancários recarregados.', kind: 'info' });
          }}
        />
      )}

      {tab === 'fornecedores' && (
        <DualPanel
          leftTitle="Fornecedores Homologados"
          leftSubtitle="Empresas com conformidade fiscal aprovada para faturamento"
          leftBadge={
            <span className="badge-micro">
              <Truck size={11} /> {fornecedores.length} fornecedores
            </span>
          }
          leftContent={
            <DataTable<FornecedorRecord>
              columns={fornecedorColumns}
              data={fornecedores}
              searchPlaceholder="Buscar fornecedor por nome ou CNPJ..."
              searchFields={['nome', 'cnpj', 'categoria', 'cidade']}
              selectable={false}
              defaultPageSize={10}
              onRowClick={(row) => setSelectedFornecedor(row)}
            />
          }
          rightTitle="Categorias de Fornecimento"
          rightSubtitle="Centros de custo e destinação contábil de compras"
          rightBadge={
            <span className="badge-micro">
              <FileSpreadsheet size={11} /> {categoriasDespesa.length} rubricas
            </span>
          }
          rightContent={
            <DataTable<CategoriaDespesaRecord>
              columns={categoriaDespesaColumns}
              data={categoriasDespesa}
              searchPlaceholder="Buscar categoria contábil..."
              searchFields={['nome', 'descricao']}
              selectable={false}
              defaultPageSize={10}
            />
          }
        />
      )}

      {tab === 'caixa' && (
        <DualPanel
          leftTitle="Tipos de Documento Fiscal"
          leftSubtitle="Validação e regras de anexo para prestação de contas"
          leftBadge={
            <span className="badge-micro">
              <FileCheck size={11} /> {tiposDoc.length} tipos
            </span>
          }
          leftContent={
            <DataTable<TipoDocumentoCaixaRecord>
              columns={tipoDocColumns}
              data={tiposDoc}
              searchPlaceholder="Buscar tipo de documento..."
              searchFields={['nome']}
              selectable={false}
              defaultPageSize={10}
            />
          }
          rightTitle="Tipos de Despesa & Limites"
          rightSubtitle="Tetos máximos aceitos por diária e despesa em campo"
          rightBadge={
            <span className="badge-micro">
              <Banknote size={11} /> {tiposDespesa.length} limites
            </span>
          }
          rightContent={
            <DataTable<TipoDespesaCaixaRecord>
              columns={tipoDespesaColumns}
              data={tiposDespesa}
              searchPlaceholder="Buscar despesa ou teto..."
              searchFields={['nome', 'categoria', 'maximoAceito']}
              selectable={false}
              defaultPageSize={10}
            />
          }
        />
      )}

      {/* Detail Drawer Fornecedor */}
      <DetailDrawer
        open={selectedFornecedor !== null}
        onClose={() => setSelectedFornecedor(null)}
        title={selectedFornecedor?.nome ?? ''}
        subtitle={`Categoria: ${selectedFornecedor?.categoria}`}
        badge={
          selectedFornecedor && (
            <span className="status-pill status-pill-accent">
              <CheckCircle2 size={12} />
              {selectedFornecedor.status}
            </span>
          )
        }
        sections={
          selectedFornecedor
            ? [
                {
                  title: 'Dados Cadastrais',
                  fields: [
                    { label: 'Razão Social', value: selectedFornecedor.nome, icon: Building },
                    { label: 'CNPJ', value: selectedFornecedor.cnpj, icon: FileText, copyable: true },
                    { label: 'Segmento', value: selectedFornecedor.categoria, icon: DollarSign }
                  ]
                },
                {
                  title: 'Canais de Contato',
                  fields: [
                    { label: 'E-mail Comercial', value: selectedFornecedor.email, icon: Mail, copyable: true },
                    { label: 'Telefone Principal', value: selectedFornecedor.telefone, icon: Phone, copyable: true },
                    { label: 'Base Operacional', value: `${selectedFornecedor.cidade} - ${selectedFornecedor.uf}`, icon: MapPin }
                  ]
                }
              ]
            : []
        }
      />

      {/* Modal Novo Banco */}
      <Modal
        open={isAddBancoModal}
        onClose={() => setIsAddBancoModal(false)}
        title="Cadastrar Instituição Bancária"
        description="Homologue um novo código bancário FEBRABAN para transações."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsAddBancoModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="novo-banco-form">
              Salvar Banco
            </Button>
          </>
        }
      >
        <form id="novo-banco-form" onSubmit={handleAddBanco} className="generic-form">
          <div className="form-group">
            <label htmlFor="banco-cod">Código FEBRABAN (3 dígitos)</label>
            <input
              id="banco-cod"
              data-autofocus
              placeholder="Ex: 237"
              maxLength={3}
              value={newBancoNum}
              onChange={(e) => setNewBancoNum(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="banco-nome">Nome do Banco</label>
            <input
              id="banco-nome"
              placeholder="Ex: Banco Bradesco S.A."
              value={newBancoNome}
              onChange={(e) => setNewBancoNome(e.target.value)}
              required
            />
          </div>
        </form>
      </Modal>

      {/* Modal Novo Fornecedor */}
      <Modal
        open={isAddFornecedorModal}
        onClose={() => setIsAddFornecedorModal(false)}
        title="Homologar Fornecedor"
        description="Cadastre um novo prestador ou fornecedor autorizado."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsAddFornecedorModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="novo-fornecedor-form">
              Confirmar Homologação
            </Button>
          </>
        }
      >
        <form id="novo-fornecedor-form" onSubmit={handleAddFornecedor} className="generic-form">
          <div className="form-group">
            <label htmlFor="forn-nome">Razão Social / Nome</label>
            <input
              id="forn-nome"
              data-autofocus
              placeholder="Ex: AUTO POSTO E RESTAURANTE SORRISO LTDA"
              value={newFornecedorNome}
              onChange={(e) => setNewFornecedorNome(e.target.value)}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="forn-cnpj">CNPJ / CPF</label>
              <input
                id="forn-cnpj"
                placeholder="00.000.000/0000-00"
                value={newFornecedorCnpj}
                onChange={(e) => setNewFornecedorCnpj(formatDocument(e.target.value))}
              />
            </div>

            <div className="form-group">
              <label htmlFor="forn-cat">Categoria de Despesa</label>
              <select
                id="forn-cat"
                value={newFornecedorCat}
                onChange={(e) => setNewFornecedorCat(e.target.value)}
              >
                {categoriasDespesa.map((cd) => (
                  <option key={cd.id} value={cd.nome}>
                    {cd.nome}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="forn-email">E-mail</label>
              <input
                id="forn-email"
                type="email"
                placeholder="contato@posto.com.br"
                value={newFornecedorEmail}
                onChange={(e) => setNewFornecedorEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="forn-tel">Telefone</label>
              <input
                id="forn-tel"
                placeholder="(66) 3544-0000"
                value={newFornecedorTel}
                onChange={(e) => setNewFornecedorTel(e.target.value)}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="forn-cidade">Cidade</label>
              <input
                id="forn-cidade"
                placeholder="Sorriso"
                value={newFornecedorCidade}
                onChange={(e) => setNewFornecedorCidade(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="forn-uf">Estado</label>
              <select
                id="forn-uf"
                value={newFornecedorUf}
                onChange={(e) => setNewFornecedorUf(e.target.value)}
              >
                <option value="MT">MT</option>
                <option value="MS">MS</option>
                <option value="PR">PR</option>
                <option value="GO">GO</option>
                <option value="RO">RO</option>
                <option value="SC">SC</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>
    </>
  );
}

function TagIcon() {
  return <CreditCard size={11} className="mr-1 inline-block" />;
}
