import { useState, type FormEvent } from 'react';
import { FileCheck2, FileText, Plus } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { DataTable } from '../../components/ui/data-table/data-table';
import { DualPanel } from '../../components/ui/data-table/dual-panel';
import { Modal } from '../../components/ui/modal';
import { Toggle } from '../../components/ui/toggle';
import { useAdministracao } from '../../providers/administracao-provider';
import { useToast } from '../../providers/toast-provider';
import type { GrupoContaPagar, RubricaContaPagarRecord, TipoDocumentoPagarRecord } from '../../data/administracao-data';
import type { ColumnDef, TableFilterConfig } from '../../types/data-grid';

const GRUPO_STYLE: Record<GrupoContaPagar, string> = {
  RH: 'status-pill-blue',
  Administrativo: 'status-pill-neutral',
  'Caixa Operacional': 'status-pill-accent',
  'Jurídico': 'status-pill-amber',
  Adiantamentos: 'status-pill-accent',
};

export function ContasPagarPanel() {
  const { rubricas, addRubrica, toggleRubricaApp, tiposDocumento } = useAdministracao();
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [nome, setNome] = useState('');
  const [grupo, setGrupo] = useState<GrupoContaPagar>('Administrativo');
  const [visivel, setVisivel] = useState(true);

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) return;
    addRubrica({ grupo, nome: nome.trim(), visivelNoAplicativo: visivel });
    setIsAddOpen(false); setNome('');
    toast({ title: 'Rubrica criada', description: `Disponível no grupo ${grupo}.` });
  };

  const filters: TableFilterConfig[] = [
    {
      key: 'grupo', label: 'Grupo da rubrica',
      options: (['RH', 'Administrativo', 'Caixa Operacional', 'Jurídico', 'Adiantamentos'] as GrupoContaPagar[])
        .map((g) => ({ label: g, value: g, count: rubricas.filter((r) => r.grupo === g).length })),
    },
  ];

  const rubricaColumns: ColumnDef<RubricaContaPagarRecord>[] = [
    {
      key: 'grupo', header: 'Grupo', width: '170px',
      render: (r) => <span className={`status-pill ${GRUPO_STYLE[r.grupo]}`}>{r.grupo}</span>,
    },
    { key: 'nome', header: 'Rubrica', render: (r) => <strong className="text-text font-medium text-xs">{r.nome}</strong> },
    {
      key: 'visivelNoAplicativo', header: 'Visível no app', width: '130px',
      render: (r) => (
        <div onClick={(e) => e.stopPropagation()} title="Exibir esta rubrica no aplicativo móvel dos colaboradores">
          <Toggle checked={r.visivelNoAplicativo} onChange={() => toggleRubricaApp(r.id)} label={`Visibilidade de ${r.nome} no aplicativo móvel`} />
        </div>
      ),
    },
  ];

  const docColumns: ColumnDef<TipoDocumentoPagarRecord>[] = [
    {
      key: 'nome', header: 'Tipo de documento',
      render: (r) => (
        <div className="flex items-center gap-2">
          <FileText size={14} className="text-muted" /><strong className="text-text font-medium text-xs">{r.nome}</strong>
        </div>
      ),
    },
    {
      key: 'exigeFiscal', header: 'Exigência', width: '150px',
      render: (r) => <span className={`status-pill ${r.exigeFiscal ? 'status-pill-accent' : 'status-pill-neutral'}`}>{r.exigeFiscal ? 'Fiscal obrigatória' : 'Sem exigência'}</span>,
    },
  ];

  return (
    <>
      <DualPanel
        leftTitle="Rubricas (Categorias)"
        leftSubtitle="Agrupadas por centro de custo — sem duplicidades"
        leftBadge={<span className="badge-micro"><FileCheck2 size={11} /> {rubricas.length} rubricas</span>}
        leftContent={
          <>
            <div className="panel-inline-action">
              <Button size="sm" onClick={() => setIsAddOpen(true)}><Plus size={14} /> Nova rubrica</Button>
            </div>
            <DataTable<RubricaContaPagarRecord>
              colecao="agrosphere.admin.rubricas"
              columns={rubricaColumns}
              data={rubricas}
              searchPlaceholder="Buscar rubrica ou grupo..."
              searchFields={['nome', 'grupo']}
              filters={filters}
              selectable={false}
              defaultPageSize={10}
            />
          </>
        }
        rightTitle="Tipos de Documento"
        rightSubtitle="Comprovantes aceitos no lançamento de contas a pagar"
        rightBadge={<span className="badge-micro"><FileText size={11} /> {tiposDocumento.length} tipos</span>}
        rightContent={
          <DataTable<TipoDocumentoPagarRecord>
            colecao="agrosphere.admin.tipos-doc"
            columns={docColumns}
            data={tiposDocumento}
            searchPlaceholder="Buscar documento..."
            searchFields={['nome']}
            selectable={false}
            defaultPageSize={8}
          />
        }
        activeRelationNotice="O grupo define o centro de custo; o documento define a exigência fiscal no lançamento."
      />

      <Modal open={isAddOpen} onClose={() => setIsAddOpen(false)} title="Nova rubrica de contas a pagar"
        description="Escolha o centro de custo correto para manter a contabilidade limpa."
        footer={<><Button variant="secondary" onClick={() => setIsAddOpen(false)}>Cancelar</Button><Button type="submit" form="nova-rubrica-form">Salvar rubrica</Button></>}>
        <form id="nova-rubrica-form" onSubmit={handleAdd} className="generic-form">
          <div className="form-group"><label htmlFor="rnome">Nome da rubrica</label>
            <input id="rnome" data-autofocus placeholder="Ex: Combustível Frota Inspeção" value={nome} onChange={(e) => setNome(e.target.value)} required /></div>
          <div className="form-group"><label htmlFor="rgrupo">Grupo / Centro de custo</label>
            <select id="rgrupo" value={grupo} onChange={(e) => setGrupo(e.target.value as GrupoContaPagar)}>
              <option value="RH">RH</option>
              <option value="Administrativo">Administrativo</option>
              <option value="Caixa Operacional">Caixa Operacional</option>
              <option value="Jurídico">Jurídico</option>
              <option value="Adiantamentos">Adiantamentos</option>
            </select></div>
          <label className="checkbox-field-wrap">
            <input type="checkbox" checked={visivel} onChange={(e) => setVisivel(e.target.checked)} />
            <span>Visível no aplicativo móvel dos colaboradores</span>
          </label>
        </form>
      </Modal>
    </>
  );
}
