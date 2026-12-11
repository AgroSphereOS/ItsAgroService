import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { usePersistentState } from '../../hooks/use-persistent-state';
import { isClients } from '../../data/cadastros-validation';
import {
  Building2,
  CheckCircle2,
  Eye,
  FileText,
  Mail,
  MapPin,
  Network,
  Phone,
  Plus
} from 'lucide-react';
import { PageHeading } from '../../components/ui/page-heading';
import { Button } from '../../components/ui/button';
import { Tabs, type TabItem } from '../../components/ui/tabs';
import { DataTable } from '../../components/ui/data-table/data-table';
import { DetailDrawer } from '../../components/ui/data-table/detail-drawer';
import { Modal } from '../../components/ui/modal';
import { useToast } from '../../providers/toast-provider';
import { INITIAL_CLIENTES, type ClienteRecord } from '../../data/cadastros-data';
import { findDuplicateDocument, formatDocument } from '../../utils/document-validation';
import type { ColumnDef, TableFilterConfig } from '../../types/data-grid';

type NivelTab = 'Todos' | 'Nacional' | 'Regional' | 'Final';

export default function ClientesPage() {
  const [clientes, setClientes] = usePersistentState<ClienteRecord[]>('agrosphere.cadastros.clientes', INITIAL_CLIENTES, isClients);
  const [params, setParams] = useSearchParams();
  const nivel = params.get('nivel');
  const activeTab: NivelTab = nivel === 'Nacional' || nivel === 'Regional' || nivel === 'Final' ? nivel : 'Todos';
  const setActiveTab = (value: NivelTab) => {
    const next = new URLSearchParams(params);
    if (value === 'Todos') next.delete('nivel'); else next.set('nivel', value);
    setParams(next);
  };
  const [selectedCliente, setSelectedCliente] = useState<ClienteRecord | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const { toast } = useToast();

  // Form states
  const [newRazao, setNewRazao] = useState('');
  const [newCnpj, setNewCnpj] = useState('');
  const [newFantasia, setNewFantasia] = useState('');
  const [formError, setFormError] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newTelefone, setNewTelefone] = useState('');
  const [newCidade, setNewCidade] = useState('');
  const [newUf, setNewUf] = useState('MT');
  const [newNivel, setNewNivel] = useState<'Nacional' | 'Regional' | 'Final'>('Nacional');

  const tabItems: TabItem<NivelTab>[] = [
    { value: 'Todos', label: 'Todos', count: clientes.length },
    { value: 'Nacional', label: 'Nacionais', count: clientes.filter(c => c.nivel === 'Nacional').length },
    { value: 'Regional', label: 'Regionais', count: clientes.filter(c => c.nivel === 'Regional').length },
    { value: 'Final', label: 'Unidades finais', count: clientes.filter(c => c.nivel === 'Final').length }
  ];

  const filteredByTab = useMemo(() => {
    if (activeTab === 'Todos') return clientes;
    return clientes.filter((c) => c.nivel === activeTab);
  }, [clientes, activeTab]);

  const filterConfigs: TableFilterConfig[] = [
    {
      key: 'uf',
      label: 'Estado (UF)',
      options: [
        { label: 'Mato Grosso (MT)', value: 'MT' },
        { label: 'Mato Grosso do Sul (MS)', value: 'MS' },
        { label: 'Paraná (PR)', value: 'PR' },
        { label: 'Goiás (GO)', value: 'GO' },
        { label: 'Rondônia (RO)', value: 'RO' },
        { label: 'Santa Catarina (SC)', value: 'SC' }
      ]
    },
    {
      key: 'status',
      label: 'Status',
      options: [
        { label: 'Ativo', value: 'Ativo' },
        { label: 'Inativo', value: 'Inativo' }
      ]
    }
  ];

  const handleAddCliente = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRazao.trim() || !newCnpj.trim()) {
      setFormError('Razão Social e CNPJ são obrigatórios.');
      return;
    }
    const duplicado = findDuplicateDocument({ items: clientes, field: 'cnpj', value: newCnpj, label: 'CNPJ' });
    if (duplicado) { setFormError(duplicado); return; }
    setFormError('');

    const newRec: ClienteRecord = {
      id: crypto.randomUUID(),
      code: String(Math.floor(100 + Math.random() * 900)),
      razaoSocial: newRazao.trim(),
      nomeFantasia: newFantasia.trim() || undefined,
      nivel: newNivel,
      cnpj: newCnpj.trim(),
      email: newEmail.trim() || 'fiscal@cliente.com.br',
      telefone: newTelefone.trim() || '(66) 3500-0000',
      cidade: newCidade.trim() || 'SORRISO',
      uf: newUf,
      status: 'Ativo'
    };

    setClientes([newRec, ...clientes]);
    setIsAddModalOpen(false);
    setNewRazao('');
    setNewCnpj('');
    setNewEmail('');
    setNewTelefone('');
    setNewCidade('');
    setNewFantasia('');
    toast({
      title: 'Cliente cadastrado com sucesso',
      description: `${newRec.razaoSocial} foi adicionado à base.`,
      kind: 'success'
    });
  };

  const columns: ColumnDef<ClienteRecord>[] = [
    {
      key: 'code',
      header: 'ID',
      width: '80px',
      render: (row) => <span className="id-badge">#{row.code}</span>
    },
    {
      key: 'razaoSocial',
      header: 'Cliente / Razão Social',
      render: (row) => (
        <div className="client-cell">
          <span className="client-name">{row.razaoSocial}</span>
          {row.nomeFantasia && <span className="client-alias">{row.nomeFantasia}</span>}
        </div>
      )
    },
    {
      key: 'nivel',
      header: 'Nível',
      width: '130px',
      render: (row) => {
        const isNac = row.nivel === 'Nacional';
        const isReg = row.nivel === 'Regional';
        return (
          <span className={`status-pill ${isNac ? 'status-pill-accent' : isReg ? 'status-pill-blue' : 'status-pill-neutral'}`}>
            <Network size={12} />
            {row.nivel}
          </span>
        );
      }
    },
    {
      key: 'cnpj',
      header: 'CNPJ',
      width: '180px',
      render: (row) => <span className="cnpj-badge font-mono">{row.cnpj}</span>
    },
    {
      key: 'email',
      header: 'E-mail Fiscal',
      render: (row) => <span className="text-secondary truncate text-xs">{row.email}</span>
    },
    {
      key: 'telefone',
      header: 'Telefone',
      width: '140px',
      render: (row) => <span className="text-muted text-xs font-mono">{row.telefone}</span>
    },
    {
      key: 'cidade',
      header: 'Localização',
      width: '160px',
      render: (row) => (
        <div className="location-cell">
          <span className="uf-badge">{row.uf}</span>
          <span className="city-label">{row.cidade}</span>
        </div>
      )
    },
    {
      key: 'actions',
      header: '',
      width: '60px',
      align: 'right',
      sortable: false,
      render: (row) => (
        <button
          type="button"
          className="table-action-btn"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedCliente(row);
          }}
          aria-label={`Ver ficha de ${row.razaoSocial}`}
        >
          <Eye size={15} />
        </button>
      )
    }
  ];

  return (
    <>
      <PageHeading
        title="Controle de Clientes"
        description="Gestão integrada de clientes nacionais, regionais e unidades de embarque."
        action={
          <Button onClick={() => setIsAddModalOpen(true)}>
            <Plus size={16} /> Novo Cliente
          </Button>
        }
      />

      <div className="table-tabs-wrapper">
        <Tabs<NivelTab>
          label="Nível do Cliente"
          value={activeTab}
          onChange={setActiveTab}
          items={tabItems}
        />
      </div>

      <DataTable<ClienteRecord>
        columns={columns}
        data={filteredByTab}
        onDelete={(ids) => setClientes((current) => current.filter((row) => !ids.includes(row.id)))}
        searchPlaceholder="Buscar por razão social, CNPJ ou cidade..."
        searchFields={['razaoSocial', 'nomeFantasia', 'cnpj', 'email', 'cidade', 'code']}
        filters={filterConfigs}
        onRowClick={(row) => setSelectedCliente(row)}
        onRefresh={() => {
          toast({ title: 'Lista atualizada', description: 'Cadastros de clientes recarregados.', kind: 'info' });
        }}
      />

      {/* Detail Drawer */}
      <DetailDrawer
        open={selectedCliente !== null}
        onClose={() => setSelectedCliente(null)}
        title={selectedCliente?.razaoSocial ?? ''}
        subtitle={selectedCliente?.nomeFantasia ? `Nome Fantasia: ${selectedCliente.nomeFantasia}` : undefined}
        badge={
          selectedCliente && (
            <span className="status-pill status-pill-accent">
              <Network size={12} />
              {selectedCliente.nivel}
            </span>
          )
        }
        sections={
          selectedCliente
            ? [
                {
                  title: 'Dados Fiscais & Cadastro',
                  fields: [
                    { label: 'Código Interno', value: `#${selectedCliente.code}`, icon: FileText, copyable: true },
                    { label: 'CNPJ', value: selectedCliente.cnpj, icon: FileText, copyable: true },
                    { label: 'Hierarquia', value: `Cliente ${selectedCliente.nivel}`, icon: Network },
                    { label: 'Situação Cadastral', value: selectedCliente.status, icon: CheckCircle2 }
                  ]
                },
                {
                  title: 'Contatos & Localização',
                  fields: [
                    { label: 'E-mail Fiscal', value: selectedCliente.email, icon: Mail, copyable: true },
                    { label: 'Telefone Principal', value: selectedCliente.telefone, icon: Phone, copyable: true },
                    { label: 'Unidade Federativa', value: `${selectedCliente.cidade} - ${selectedCliente.uf}`, icon: MapPin },
                    ...(selectedCliente.holdingPai
                      ? [{ label: 'Vínculo com Holding', value: selectedCliente.holdingPai, icon: Building2 }]
                      : [])
                  ]
                }
              ]
            : []
        }
      />

      {/* Modal Novo Cliente */}
      <Modal
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Cadastrar Novo Cliente"
        description="Adicione uma holding, filial regional ou unidade final ao AgroSphere'OS."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsAddModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="novo-cliente-form">
              Salvar Cliente
            </Button>
          </>
        }
      >
        <form id="novo-cliente-form" onSubmit={handleAddCliente} className="generic-form">
          <div className="form-group">
            <label htmlFor="cliente-razao">Razão Social</label>
            <input
              id="cliente-razao"
              data-autofocus
              placeholder="Ex: CARGILL AGRÍCOLA S/A - FILIAL MATO GROSSO"
              value={newRazao}
              onChange={(e) => setNewRazao(e.target.value)}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="cliente-cnpj">CNPJ</label>
              <input
                id="cliente-cnpj"
                placeholder="00.000.000/0000-00"
                value={newCnpj}
                onChange={(e) => { setNewCnpj(formatDocument(e.target.value)); setFormError(''); }}
                aria-invalid={Boolean(formError)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="cliente-nivel">Nível do Cliente</label>
              <select
                id="cliente-nivel"
                value={newNivel}
                onChange={(e) => setNewNivel(e.target.value as 'Nacional' | 'Regional' | 'Final')}
              >
                <option value="Nacional">Nacional (Holding / Matriz)</option>
                <option value="Regional">Regional (Supervisão Estadual)</option>
                <option value="Final">Final (Unidade de Embarque / Terminal)</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="cliente-fantasia">Nome Fantasia (opcional)</label>
            <input
              id="cliente-fantasia"
              placeholder="Ex: Cargill, ADM, Bunge"
              value={newFantasia}
              onChange={(e) => setNewFantasia(e.target.value)}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="cliente-email">E-mail Fiscal</label>
              <input
                id="cliente-email"
                type="email"
                placeholder="fiscal@empresa.com.br"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="cliente-tel">Telefone</label>
              <input
                id="cliente-tel"
                placeholder="(00) 0000-0000"
                value={newTelefone}
                onChange={(e) => setNewTelefone(e.target.value)}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="cliente-cidade">Cidade</label>
              <input
                id="cliente-cidade"
                placeholder="Ex: Sorriso"
                value={newCidade}
                onChange={(e) => setNewCidade(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="cliente-uf">Estado (UF)</label>
              <select
                id="cliente-uf"
                value={newUf}
                onChange={(e) => setNewUf(e.target.value)}
              >
                <option value="MT">MT - Mato Grosso</option>
                <option value="MS">MS - Mato Grosso do Sul</option>
                <option value="PR">PR - Paraná</option>
                <option value="GO">GO - Goiás</option>
                <option value="RO">RO - Rondônia</option>
                <option value="SC">SC - Santa Catarina</option>
                <option value="PA">PA - Pará</option>
                <option value="SP">SP - São Paulo</option>
              </select>
            </div>
          </div>
          {formError && <span className="field-error" role="alert">{formError}</span>}
        </form>
      </Modal>
    </>
  );
}
