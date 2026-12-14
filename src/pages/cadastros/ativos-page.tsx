import { useState, useMemo } from 'react';
import { usePersistentState } from '../../hooks/use-persistent-state';
import { isAssetCategories, isBrands } from '../../data/cadastros-validation';
import {
  Boxes,
  Plus,
  ShieldAlert,
  Tag,
  Wrench
} from 'lucide-react';
import { PageHeading } from '../../components/ui/page-heading';
import { Button } from '../../components/ui/button';
import { DualPanel } from '../../components/ui/data-table/dual-panel';
import { DataTable } from '../../components/ui/data-table/data-table';
import { Modal } from '../../components/ui/modal';
import { useToast } from '../../providers/toast-provider';
import {
  type CategoriaAtivoRecord,
  type MarcaAtivoRecord,
} from '../../data/cadastros-data';
import type { ColumnDef } from '../../types/data-grid';
import { colecaoInicial } from '../../dados/dados';

export default function AtivosPage() {
  const [categorias, setCategorias] = usePersistentState<CategoriaAtivoRecord[]>('agrosphere.cadastros.categorias-ativos', () => colecaoInicial<CategoriaAtivoRecord>('asset_categories'), isAssetCategories);
  const [marcas, setMarcas] = usePersistentState<MarcaAtivoRecord[]>('agrosphere.cadastros.marcas', () => colecaoInicial<MarcaAtivoRecord>('brands'), isBrands);
  const [selectedCategoria, setSelectedCategoria] = useState<CategoriaAtivoRecord | null>(null);

  // Modals
  const [isAddCatModal, setIsAddCatModal] = useState(false);
  const [isAddMarcaModal, setIsAddMarcaModal] = useState(false);
  const [newCatNome, setNewCatNome] = useState('');
  const [newCatTipo, setNewCatTipo] = useState<'Equipamento' | 'TI & Telecom' | 'Veículos'>('Equipamento');
  const [newCatCriticidade, setNewCatCriticidade] = useState<'Alta' | 'Média' | 'Normal'>('Alta');
  const [newMarcaNome, setNewMarcaNome] = useState('');
  const [newMarcaOrigem, setNewMarcaOrigem] = useState('Nacional');

  const { toast } = useToast();

  const handleAddCategoria = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatNome.trim()) return;
    const newCat: CategoriaAtivoRecord = {
      id: crypto.randomUUID(),
      nome: newCatNome.trim().toUpperCase(),
      tipo: newCatTipo,
      criticidade: newCatCriticidade,
      totalAtivos: 0
    };
    setCategorias([newCat, ...categorias]);
    setIsAddCatModal(false);
    setNewCatNome('');
    toast({ title: 'Categoria cadastrada', description: `${newCat.nome} adicionada ao inventário de ativos.` });
  };

  const handleAddMarca = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMarcaNome.trim()) return;
    const newM: MarcaAtivoRecord = {
      id: crypto.randomUUID(),
      nome: newMarcaNome.trim().toUpperCase(),
      origem: newMarcaOrigem,
      totalItens: 0,
      categoriaPadrao: selectedCategoria ? selectedCategoria.nome : 'Geral'
    };
    setMarcas([newM, ...marcas]);
    setIsAddMarcaModal(false);
    setNewMarcaNome('');
    toast({ title: 'Marca homologada', description: `Marca ${newM.nome} cadastrada no sistema.` });
  };

  // Filter marcas if a category is selected
  const displayMarcas = useMemo(() => {
    if (!selectedCategoria) return marcas;
    // Suggest items matching or return all with highlighted relevance
    return marcas;
  }, [marcas, selectedCategoria]);

  const categoriaColumns: ColumnDef<CategoriaAtivoRecord>[] = [
    {
      key: 'nome',
      header: 'Nome da categoria',
      render: (row) => (
        <div className="flex flex-col">
          <strong className="text-text font-medium text-xs">{row.nome}</strong>
          <span className="text-[13px] text-muted">{row.tipo}</span>
        </div>
      )
    },
    {
      key: 'criticidade',
      header: 'Criticidade',
      width: '110px',
      render: (row) => (
        <span
          className={`status-pill ${
            row.criticidade === 'Alta'
              ? 'status-pill-amber'
              : row.criticidade === 'Média'
              ? 'status-pill-blue'
              : 'status-pill-neutral'
          }`}
        >
          {row.criticidade === 'Alta' && <ShieldAlert size={11} />}
          {row.criticidade}
        </span>
      )
    },
    {
      key: 'totalAtivos',
      header: 'Qtd. ativos',
      width: '110px',
      render: (row) => (
        <span className="count-pill">
          <Boxes size={11} />
          {row.totalAtivos} un.
        </span>
      )
    }
  ];

  const marcaColumns: ColumnDef<MarcaAtivoRecord>[] = [
    {
      key: 'nome',
      header: 'Nome da marca',
      render: (row) => (
        <div className="flex flex-col">
          <strong className="text-text font-medium text-xs">{row.nome}</strong>
          <span className="text-[13px] text-muted">Origem: {row.origem}</span>
        </div>
      )
    },
    {
      key: 'totalItens',
      header: 'Itens em uso',
      width: '110px',
      render: (row) => (
        <span className="count-pill">
          <Tag size={11} />
          {row.totalItens} un.
        </span>
      )
    }
  ];

  return (
    <>
      <PageHeading
        title="Ativos: Categorias & Marcas"
        description="Gestão integrada do catálogo de equipamentos, TI, ferramentas de campo e fabricantes homologados."
        action={
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setIsAddMarcaModal(true)}>
              <Plus size={15} /> Nova marca
            </Button>
            <Button size="sm" onClick={() => setIsAddCatModal(true)}>
              <Plus size={15} /> Nova categoria
            </Button>
          </div>
        }
      />

      <DualPanel
        leftTitle="Categorias de Ativos"
        leftSubtitle="Classificação de balanças, caladores, laudos e conectividade"
        leftBadge={
          <span className="badge-micro">
            <Wrench size={11} /> {categorias.length} categorias
          </span>
        }
        leftContent={
          <DataTable<CategoriaAtivoRecord>
            colecao="agrosphere.cadastros.categorias-ativos"
            columns={categoriaColumns}
            data={categorias}
            searchPlaceholder="Buscar categoria de ativo..."
            searchFields={['nome', 'tipo']}
            selectable={false}
            defaultPageSize={10}
            onRowClick={(row) => {
              if (selectedCategoria?.id === row.id) {
                setSelectedCategoria(null);
              } else {
                setSelectedCategoria(row);
                toast({
                  title: `Categoria selecionada: ${row.nome}`,
                  description: 'Você pode vincular novas marcas ou analisar especificações técnicas.',
                  kind: 'info'
                });
              }
            }}
          />
        }
        rightTitle="Marcas & Fabricantes"
        rightSubtitle="Fornecedores de tecnologia e reposição autorizados"
        rightBadge={
          <span className="badge-micro">
            <Tag size={11} /> {marcas.length} marcas
          </span>
        }
        rightContent={
          <DataTable<MarcaAtivoRecord>
            colecao="agrosphere.cadastros.marcas"
            columns={marcaColumns}
            data={displayMarcas}
            searchPlaceholder="Buscar marca ou fabricante..."
            searchFields={['nome', 'origem']}
            selectable={false}
            defaultPageSize={10}
          />
        }
        activeRelationNotice={
          selectedCategoria
            ? `Filtrando ou correlacionando marcas homologadas para: ${selectedCategoria.nome}`
            : undefined
        }
      />

      {/* Modal Nova categoria */}
      <Modal
        open={isAddCatModal}
        onClose={() => setIsAddCatModal(false)}
        title="Cadastrar categoria de ativo"
        description="Crie uma nova classificação técnica para bens e equipamentos."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsAddCatModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="nova-cat-form">
              Salvar categoria
            </Button>
          </>
        }
      >
        <form id="nova-cat-form" onSubmit={handleAddCategoria} className="generic-form">
          <div className="form-group">
            <label htmlFor="cat-name">Nome da Categoria</label>
            <input
              id="cat-name"
              data-autofocus
              placeholder="Ex: SONDA COLETORA HIDRÁULICA"
              value={newCatNome}
              onChange={(e) => setNewCatNome(e.target.value)}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="cat-tipo">Tipo de Patrimônio</label>
              <select
                id="cat-tipo"
                value={newCatTipo}
                onChange={(e) => setNewCatTipo(e.target.value as 'Equipamento' | 'TI & Telecom' | 'Veículos')}
              >
                <option value="Equipamento">Equipamento Laboratorial</option>
                <option value="TI & Telecom">TI, Impressão & Telecom</option>
                <option value="Veículos">Veículos & Transporte</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="cat-crit">Nível de Criticidade</label>
              <select
                id="cat-crit"
                value={newCatCriticidade}
                onChange={(e) => setNewCatCriticidade(e.target.value as 'Alta' | 'Média' | 'Normal')}
              >
                <option value="Alta">Alta (Impacta inspeção)</option>
                <option value="Média">Média (Apoio operacional)</option>
                <option value="Normal">Normal (Consumo interno)</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      {/* Modal Nova marca */}
      <Modal
        open={isAddMarcaModal}
        onClose={() => setIsAddMarcaModal(false)}
        title="Homologar Nova marca"
        description="Cadastre um fabricante aprovado para fornecimento de equipamentos."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsAddMarcaModal(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="nova-marca-form">
              Salvar fabricante
            </Button>
          </>
        }
      >
        <form id="nova-marca-form" onSubmit={handleAddMarca} className="generic-form">
          <div className="form-group">
            <label htmlFor="marca-name">Nome do Fabricante / Marca</label>
            <input
              id="marca-name"
              data-autofocus
              placeholder="Ex: METTLER TOLEDO"
              value={newMarcaNome}
              onChange={(e) => setNewMarcaNome(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="marca-origem">Procedência</label>
            <select
              id="marca-origem"
              value={newMarcaOrigem}
              onChange={(e) => setNewMarcaOrigem(e.target.value)}
            >
              <option value="Nacional">Indústria Nacional</option>
              <option value="Importado">Importado / Certificado</option>
              <option value="Veículos">Montadora Automotiva</option>
            </select>
          </div>
        </form>
      </Modal>
    </>
  );
}
