import { useState } from 'react';
import { usePersistentState } from '../../hooks/use-persistent-state';
import { isRoles, isEmployees } from '../../data/cadastros-validation';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Eye,
  FileCheck2,
  IdCard,
  MapPin,
  Plus,
  ShieldCheck,
  User,
  Users
} from 'lucide-react';
import { PageHeading } from '../../components/ui/page-heading';
import { Button } from '../../components/ui/button';
import { DataTable } from '../../components/ui/data-table/data-table';
import { DetailDrawer } from '../../components/ui/data-table/detail-drawer';
import { Modal } from '../../components/ui/modal';
import { useToast } from '../../providers/toast-provider';
import {
  INITIAL_CARGOS,
  INITIAL_FUNCIONARIOS,
  type CargoRecord,
  type FuncionarioRecord
} from '../../data/cadastros-data';
import type { ColumnDef, TableFilterConfig } from '../../types/data-grid';

type EquipeTab = 'funcionarios' | 'cargos';

export default function EquipePage({ view = 'funcionarios' }: { view?: EquipeTab }) {
  const tab = view;
  const [funcionarios, setFuncionarios] = usePersistentState<FuncionarioRecord[]>('agrosphere.cadastros.funcionarios', INITIAL_FUNCIONARIOS, isEmployees);
  const [cargos, setCargos] = usePersistentState<CargoRecord[]>('agrosphere.cadastros.cargos', INITIAL_CARGOS, isRoles);
  const [selectedFuncionario, setSelectedFuncionario] = useState<FuncionarioRecord | null>(null);
  const [selectedCargo, setSelectedCargo] = useState<CargoRecord | null>(null);

  // Modals
  const [isAddFuncionarioModal, setIsAddFuncionarioModal] = useState(false);
  const [isAddCargoModal, setIsAddCargoModal] = useState(false);

  // Funcionario form
  const [fNome, setFNome] = useState('');
  const [fCpf, setFCpf] = useState('');
  const [fCargo, setFCargo] = useState('CLASSIFICADOR I');
  const [fSupervisao, setFSupervisao] = useState('SORRISO MT');
  const [fTipo, setFTipo] = useState<'Efetivo' | 'Intermitente' | 'Diarista'>('Efetivo');

  // Cargo form
  const [cCargoNome, setCCargoNome] = useState('');
  const [cTipo, setCTipo] = useState<'Administrativo' | 'Operacional' | 'Diretoria'>('Operacional');
  const [cDescricao, setCDescricao] = useState('');
  const [cIsCoord, setCIsCoord] = useState(false);
  const [cIsSuperv, setCIsSuperv] = useState(false);

  const { toast } = useToast();

  const funcionarioFilters: TableFilterConfig[] = [
    {
      key: 'tipoContrato',
      label: 'Regime de Contrato',
      options: [
        { label: 'Efetivo', value: 'Efetivo' },
        { label: 'Intermitente', value: 'Intermitente' },
        { label: 'Diarista', value: 'Diarista' }
      ]
    },
    {
      key: 'situacao',
      label: 'Situação',
      options: [
        { label: 'Ativo', value: 'Ativo' },
        { label: 'Férias', value: 'Férias' },
        { label: 'Desligado', value: 'Desligado' }
      ]
    }
  ];

  const cargoFilters: TableFilterConfig[] = [
    {
      key: 'tipo',
      label: 'Área do Cargo',
      options: [
        { label: 'Operacional', value: 'Operacional' },
        { label: 'Administrativo', value: 'Administrativo' },
        { label: 'Diretoria', value: 'Diretoria' }
      ]
    }
  ];

  const handleAddFuncionario = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fNome.trim() || !fCpf.trim()) {
      toast({ title: 'Atenção', description: 'Preencha o nome e o CPF do colaborador.', kind: 'warning' });
      return;
    }

    const newF: FuncionarioRecord = {
      id: crypto.randomUUID(),
      code: String(Math.floor(1000 + Math.random() * 9000)),
      nome: fNome.trim().toUpperCase(),
      cpf: fCpf.trim(),
      cargo: fCargo,
      supervisao: fSupervisao,
      admissao: new Intl.DateTimeFormat('pt-BR').format(new Date()),
      tipoContrato: fTipo,
      situacao: 'Ativo'
    };

    setFuncionarios([newF, ...funcionarios]);
    setIsAddFuncionarioModal(false);
    setFNome('');
    setFCpf('');
    toast({
      title: 'Funcionário cadastrado',
      description: `${newF.nome} adicionado ao quadro de colaboradores.`,
      kind: 'success'
    });
  };

  const handleAddCargo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cCargoNome.trim()) {
      toast({ title: 'Atenção', description: 'Informe o nome do cargo.', kind: 'warning' });
      return;
    }

    const newC: CargoRecord = {
      id: crypto.randomUUID(),
      nome: cCargoNome.trim().toUpperCase(),
      coordenador: cIsCoord,
      supervisor: cIsSuperv,
      tipo: cTipo,
      descricao: cDescricao.trim() || 'Sem descrição cadastrada',
      totalFuncionarios: 0
    };

    setCargos([newC, ...cargos]);
    setIsAddCargoModal(false);
    setCCargoNome('');
    setCDescricao('');
    toast({
      title: 'Cargo criado com sucesso',
      description: `Cargo ${newC.nome} integrado à matriz funcional.`,
      kind: 'success'
    });
  };

  const funcionarioColumns: ColumnDef<FuncionarioRecord>[] = [
    {
      key: 'code',
      header: 'ID',
      width: '80px',
      render: (row) => <span className="id-badge">#{row.code}</span>
    },
    {
      key: 'nome',
      header: 'Colaborador',
      render: (row) => (
        <div className="user-cell">
          <div className="user-avatar-tiny bg-accent-soft text-accent">
            {row.nome.split(' ').slice(0, 2).map(n => n[0]).join('')}
          </div>
          <div className="user-info">
            <span className="user-name">{row.nome}</span>
            <span className="user-subtext font-mono">CPF: {row.cpf}</span>
          </div>
        </div>
      )
    },
    {
      key: 'cargo',
      header: 'Cargo / função',
      render: (row) => (
        <span className="cargo-tag">
          <Briefcase size={13} className="text-muted" />
          {row.cargo}
        </span>
      )
    },
    {
      key: 'supervisao',
      header: 'Supervisão / posto',
      width: '180px',
      render: (row) => (
        <div className="vinculo-cell">
          <MapPin size={13} className="text-muted" />
          <span>{row.supervisao}</span>
        </div>
      )
    },
    {
      key: 'tipoContrato',
      header: 'Regime',
      width: '140px',
      render: (row) => {
        const isEfetivo = row.tipoContrato === 'Efetivo';
        const isInterm = row.tipoContrato === 'Intermitente';
        return (
          <span className={`status-pill ${isEfetivo ? 'status-pill-accent' : isInterm ? 'status-pill-blue' : 'status-pill-amber'}`}>
            <IdCard size={12} />
            {row.tipoContrato}
          </span>
        );
      }
    },
    {
      key: 'admissao',
      header: 'Admissão',
      width: '120px',
      render: (row) => <span className="text-xs text-secondary font-mono">{row.admissao}</span>
    },
    {
      key: 'situacao',
      header: 'Status',
      width: '110px',
      render: (row) => (
        <span className={`status-pill ${row.situacao === 'Ativo' ? 'status-pill-accent' : 'status-pill-neutral'}`}>
          <span className="status-indicator-dot" />
          {row.situacao}
        </span>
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
            setSelectedFuncionario(row);
          }}
          aria-label={`Ver prontuário de ${row.nome}`}
        >
          <Eye size={15} />
        </button>
      )
    }
  ];

  const cargoColumns: ColumnDef<CargoRecord>[] = [
    {
      key: 'nome',
      header: 'Nome do cargo',
      render: (row) => (
        <div className="cargo-cell">
          <strong className="text-text font-medium">{row.nome}</strong>
          <span className="text-xs text-muted block mt-0.5">{row.descricao}</span>
        </div>
      )
    },
    {
      key: 'tipo',
      header: 'Área',
      width: '160px',
      render: (row) => (
        <span className="status-pill status-pill-neutral">
          <Briefcase size={12} />
          {row.tipo}
        </span>
      )
    },
    {
      key: 'coordenador',
      header: 'Coordenação',
      width: '130px',
      render: (row) => (
        <span className={`status-pill ${row.coordenador ? 'status-pill-accent' : 'status-pill-neutral'}`}>
          {row.coordenador ? 'Sim (Líder)' : 'Não'}
        </span>
      )
    },
    {
      key: 'supervisor',
      header: 'Supervisão',
      width: '130px',
      render: (row) => (
        <span className={`status-pill ${row.supervisor ? 'status-pill-accent' : 'status-pill-neutral'}`}>
          {row.supervisor ? 'Sim' : 'Não'}
        </span>
      )
    },
    {
      key: 'totalFuncionarios',
      header: 'Efetivo alocado',
      width: '150px',
      render: (row) => (
        <span className="count-pill">
          <Users size={12} />
          {row.totalFuncionarios} colaboradores
        </span>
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
            setSelectedCargo(row);
          }}
          aria-label={`Ver cargo ${row.nome}`}
        >
          <Eye size={15} />
        </button>
      )
    }
  ];

  return (
    <>
      <PageHeading
        title="Equipe & Estrutura Funcional"
        description="Gestão de quadro de funcionários, contratos operacionais e matriz de cargos."
        action={
          <Button
            onClick={() => {
              if (tab === 'funcionarios') setIsAddFuncionarioModal(true);
              else setIsAddCargoModal(true);
            }}
          >
            <Plus size={16} />
            {tab === 'funcionarios' ? 'Novo funcionário' : 'Novo cargo'}
          </Button>
        }
      />

      {tab === 'funcionarios' ? (
        <DataTable<FuncionarioRecord>
          columns={funcionarioColumns}
          data={funcionarios}
          onDelete={(ids) => setFuncionarios((current) => current.filter((row) => !ids.includes(row.id)))}
          searchPlaceholder="Buscar colaborador por nome, CPF ou supervisão..."
          searchFields={['nome', 'cpf', 'cargo', 'supervisao', 'code']}
          filters={funcionarioFilters}
          dateField="admissao"
          dateFieldLabel="Data de admissão"
          onRowClick={(row) => setSelectedFuncionario(row)}
          onRefresh={() => {
            toast({ title: 'Lista atualizada', description: 'Dados de colaboradores recarregados.', kind: 'info' });
          }}
        />
      ) : (
        <DataTable<CargoRecord>
          columns={cargoColumns}
          data={cargos}
          onDelete={(ids) => setCargos((current) => current.filter((row) => !ids.includes(row.id)))}
          searchPlaceholder="Buscar cargo por nome ou descrição..."
          searchFields={['nome', 'descricao', 'tipo']}
          filters={cargoFilters}
          onRowClick={(row) => setSelectedCargo(row)}
          onRefresh={() => {
            toast({ title: 'Lista atualizada', description: 'Matriz de cargos recarregada.', kind: 'info' });
          }}
        />
      )}

      {/* Detail Drawer Funcionario */}
      <DetailDrawer
        open={selectedFuncionario !== null}
        onClose={() => setSelectedFuncionario(null)}
        title={selectedFuncionario?.nome ?? ''}
        subtitle={`Cargo: ${selectedFuncionario?.cargo}`}
        badge={
          selectedFuncionario && (
            <span className="status-pill status-pill-accent">
              <IdCard size={12} />
              {selectedFuncionario.tipoContrato}
            </span>
          )
        }
        sections={
          selectedFuncionario
            ? [
                {
                  title: 'Dados Profissionais',
                  fields: [
                    { label: 'Matrícula', value: `#${selectedFuncionario.code}`, icon: IdCard, copyable: true },
                    { label: 'CPF', value: selectedFuncionario.cpf, icon: User, copyable: true },
                    { label: 'Cargo Oficial', value: selectedFuncionario.cargo, icon: Briefcase },
                    { label: 'Regime Contratual', value: selectedFuncionario.tipoContrato, icon: FileCheck2 }
                  ]
                },
                {
                  title: 'Alocação Operacional',
                  fields: [
                    { label: 'Polo de Supervisão', value: selectedFuncionario.supervisao, icon: MapPin },
                    { label: 'Data de Admissão', value: selectedFuncionario.admissao, icon: Calendar },
                    { label: 'Situação Atual', value: selectedFuncionario.situacao, icon: CheckCircle2 }
                  ]
                }
              ]
            : []
        }
      />

      {/* Detail Drawer Cargo */}
      <DetailDrawer
        open={selectedCargo !== null}
        onClose={() => setSelectedCargo(null)}
        title={selectedCargo?.nome ?? ''}
        subtitle={`Área: ${selectedCargo?.tipo}`}
        badge={
          selectedCargo && (
            <span className="status-pill status-pill-accent">
              <Briefcase size={12} />
              {selectedCargo.tipo}
            </span>
          )
        }
        sections={
          selectedCargo
            ? [
                {
                  title: 'Definição do Cargo',
                  fields: [
                    { label: 'Título Oficial', value: selectedCargo.nome, icon: Briefcase },
                    { label: 'Descrição de Atividades', value: selectedCargo.descricao, icon: FileCheck2 },
                    { label: 'Papel de Coordenação', value: selectedCargo.coordenador ? 'Sim (Liderança)' : 'Não', icon: ShieldCheck },
                    { label: 'Papel de Supervisão', value: selectedCargo.supervisor ? 'Sim (Supervisor)' : 'Não', icon: ShieldCheck }
                  ]
                },
                {
                  title: 'Efetivo em Operação',
                  fields: [
                    { label: 'Colaboradores Ativos no Cargo', value: `${selectedCargo.totalFuncionarios} profissionais`, icon: Users }
                  ]
                }
              ]
            : []
        }
      />

      {/* Modal Novo Funcionário */}
      <Modal
        open={isAddFuncionarioModal}
        onClose={() => setIsAddFuncionarioModal(false)}
        title="Admitir / Cadastrar Funcionário"
        description="Inclua um novo colaborador à equipe do AgroSphere'OS."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsAddFuncionarioModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="novo-func-form">
              Confirmar admissão
            </Button>
          </>
        }
      >
        <form id="novo-func-form" onSubmit={handleAddFuncionario} className="generic-form">
          <div className="form-group">
            <label htmlFor="f-nome">Nome Completo do Colaborador</label>
            <input
              id="f-nome"
              data-autofocus
              placeholder="Ex: MARCELO GALLO"
              value={fNome}
              onChange={(e) => setFNome(e.target.value)}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="f-cpf">CPF</label>
              <input
                id="f-cpf"
                placeholder="000.000.000-00"
                value={fCpf}
                onChange={(e) => setFCpf(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="f-tipo">Regime de Contrato</label>
              <select
                id="f-tipo"
                value={fTipo}
                onChange={(e) => setFTipo(e.target.value as 'Efetivo' | 'Intermitente' | 'Diarista')}
              >
                <option value="Efetivo">Efetivo CLT</option>
                <option value="Intermitente">Intermitente</option>
                <option value="Diarista">Diarista Safrista</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="f-cargo">Cargo Designado</label>
              <select
                id="f-cargo"
                value={fCargo}
                onChange={(e) => setFCargo(e.target.value)}
              >
                {cargos.map((c) => (
                  <option key={c.id} value={c.nome}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="f-supervisao">Posto de Supervisão</label>
              <select
                id="f-supervisao"
                value={fSupervisao}
                onChange={(e) => setFSupervisao(e.target.value)}
              >
                <option value="SORRISO MT">SORRISO MT</option>
                <option value="SINOP MT">SINOP MT</option>
                <option value="NOVA MUTUM MT">NOVA MUTUM MT</option>
                <option value="RIO VERDE GO">RIO VERDE GO</option>
                <option value="PASSO FUNDO RS">PASSO FUNDO RS</option>
                <option value="CASCAVEL PR">CASCAVEL PR</option>
                <option value="LONDRINA PR">LONDRINA PR</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      {/* Modal Novo Cargo */}
      <Modal
        open={isAddCargoModal}
        onClose={() => setIsAddCargoModal(false)}
        title="Criar Novo Cargo"
        description="Defina funções, níveis de permissão e liderança."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsAddCargoModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="novo-cargo-form">
              Salvar cargo
            </Button>
          </>
        }
      >
        <form id="novo-cargo-form" onSubmit={handleAddCargo} className="generic-form">
          <div className="form-group">
            <label htmlFor="c-nome">Nome da Função / Cargo</label>
            <input
              id="c-nome"
              data-autofocus
              placeholder="Ex: ENGENHEIRO AGRÔNOMO INSPEÇÃO"
              value={cCargoNome}
              onChange={(e) => setCCargoNome(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="c-tipo">Área Funcional</label>
            <select
              id="c-tipo"
              value={cTipo}
              onChange={(e) => setCTipo(e.target.value as 'Administrativo' | 'Operacional' | 'Diretoria')}
            >
              <option value="Operacional">Operacional (Campo & Laudos)</option>
              <option value="Administrativo">Administrativo & Controladoria</option>
              <option value="Diretoria">Diretoria Executiva</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="c-desc">Descrição e Responsabilidades</label>
            <textarea
              id="c-desc"
              rows={3}
              placeholder="Descreva as atribuições principais desta função..."
              value={cDescricao}
              onChange={(e) => setCDescricao(e.target.value)}
            />
          </div>

          <div className="form-row">
            <label className="checkbox-field-wrap">
              <input
                type="checkbox"
                checked={cIsCoord}
                onChange={(e) => setCIsCoord(e.target.checked)}
              />
              <span>Função de Coordenação</span>
            </label>

            <label className="checkbox-field-wrap">
              <input
                type="checkbox"
                checked={cIsSuperv}
                onChange={(e) => setCIsSuperv(e.target.checked)}
              />
              <span>Função de Supervisão</span>
            </label>
          </div>
        </form>
      </Modal>
    </>
  );
}
