import { useMemo, useState } from 'react';
import { Building2, GitBranch, LayoutGrid, MapPin, Network, Phone, Plus, UserRoundCog, Users } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { DataTable } from '../../components/ui/data-table/data-table';
import { DualPanel } from '../../components/ui/data-table/dual-panel';
import { Modal } from '../../components/ui/modal';
import { useOperacao } from '../../providers/operacao-provider';
import { useToast } from '../../providers/toast-provider';
import { maskCnpj, maskCpf, maskPhone } from '../../data/operacao-data';
import type { ColumnDef } from '../../types/data-grid';

/* ============================================================
 * MALHA OPERACIONAL — Coordenações › Supervisões › Vínculos
 * ============================================================ */

export function MalhaOperacionalPanel() {
  const { coordenacoes, supervisoes, vinculos, addCoordenacao, addSupervisao, addVinculo } = useOperacao();
  const { toast } = useToast();
  const [coordenacaoSel, setCoordenacaoSel] = useState<string | null>(null);
  const [supervisaoSel, setSupervisaoSel] = useState<string | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formNome, setFormNome] = useState('');
  const [formResponsavel, setFormResponsavel] = useState('');
  const [formTelefone, setFormTelefone] = useState('');
  const [formUf, setFormUf] = useState('MT');
  const [formTipo, setFormTipo] = useState('Armazém / Silo');

  const supervisoesFiltradas = useMemo(() => {
    if (!coordenacaoSel) return supervisoes;
    return supervisoes.filter((s) => s.coordenacaoId === coordenacaoSel);
  }, [supervisoes, coordenacaoSel]);

  const vinculosFiltrados = useMemo(() => {
    if (supervisaoSel) return vinculos.filter((v) => v.supervisaoId === supervisaoSel);
    if (coordenacaoSel) return vinculos.filter((v) => supervisoesFiltradas.some((s) => s.id === v.supervisaoId));
    return vinculos;
  }, [vinculos, supervisaoSel, coordenacaoSel, supervisoesFiltradas]);

  const submitAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNome.trim()) return;
    const nome = formNome.trim().toUpperCase();
    if (supervisaoSel) {
      const sup = supervisoes.find((s) => s.id === supervisaoSel);
      if (!sup) return;
      addVinculo({ cidade: nome, uf: formUf, tipoLocal: formTipo, supervisaoId: sup.id, supervisaoNome: sup.nome, coordenacaoNome: sup.coordenacaoNome });
      toast({ title: 'Vínculo criado', description: `${nome} vinculado à supervisão ${sup.nome}.` });
    } else if (!coordenacaoSel) {
      if (!formResponsavel.trim()) return;
      addCoordenacao({ nome, coordenador: formResponsavel.trim().toUpperCase(), telefone: formTelefone.trim(), localizacao: formUf, uf: formUf });
      toast({ title: 'Coordenação cadastrada', description: 'Adicionada à malha operacional.' });
    } else {
      const coord = coordenacoes.find((c) => c.id === coordenacaoSel);
      if (!coord) return;
      addSupervisao({ nome, supervisor: formResponsavel.trim().toUpperCase() || 'A definir', coordenacaoId: coord.id, coordenacaoNome: coord.nome, totalLocais: 0 });
      toast({ title: 'Supervisão cadastrada', description: `Vinculada à coordenação ${coord.nome}.` });
    }
    setIsAddOpen(false);
    setFormNome(''); setFormResponsavel(''); setFormTelefone('');
  };

  const coordColumns: ColumnDef<(typeof coordenacoes)[number]>[] = [
    { key: 'nome', header: 'Coordenação', render: (r) => <span className="hierarchy-node"><Network size={14} className="text-accent" /><strong>{r.nome}</strong></span> },
    { key: 'coordenador', header: 'Responsável', render: (r) => <span className="hierarchy-person">{r.coordenador}</span> },
    { key: 'telefone', header: 'Telefone', width: '150px', render: (r) => <span className="font-mono text-xs">{r.telefone}</span> },
    { key: 'localizacao', header: 'Localização', width: '150px', render: (r) => <span className="status-pill status-pill-neutral">{r.localizacao}</span> },
  ];

  const supColumns: ColumnDef<(typeof supervisoes)[number]>[] = [
    { key: 'nome', header: 'Supervisão', render: (r) => <span className="hierarchy-node"><GitBranch size={14} className="text-accent" /><strong>{r.nome}</strong></span> },
    { key: 'supervisor', header: 'Supervisor', render: (r) => <span className="hierarchy-person">{r.supervisor}</span> },
    { key: 'coordenacaoNome', header: 'Coordenação', width: '170px', render: (r) => <span className="status-pill status-pill-blue">{r.coordenacaoNome}</span> },
    { key: 'totalLocais', header: 'Locais', width: '110px', render: (r) => <span className="count-pill"><MapPin size={11} />{r.totalLocais}</span> },
  ];

  const vinculoColumns: ColumnDef<(typeof vinculos)[number]>[] = [
    { key: 'cidade', header: 'Cidade', render: (r) => <span className="hierarchy-node"><MapPin size={14} className="text-accent" /><strong>{r.cidade}</strong></span> },
    { key: 'uf', header: 'UF', width: '70px', render: (r) => <span className="uf-badge">{r.uf}</span> },
    { key: 'tipoLocal', header: 'Tipo do local', width: '180px', render: (r) => <span className="status-pill status-pill-neutral">{r.tipoLocal}</span> },
    { key: 'supervisaoNome', header: 'Supervisão', width: '200px', render: (r) => <span className="hierarchy-person">{r.supervisaoNome}</span> },
    { key: 'coordenacaoNome', header: 'Coordenação', width: '150px', render: (r) => <span className="status-pill status-pill-blue">{r.coordenacaoNome}</span> },
  ];

  const modoModal = supervisaoSel ? 'vinculo' : coordenacaoSel ? 'supervisao' : 'coordenacao';

  return (
    <div className="hierarchy-shell">
      <div className="hierarchy-cascade" role="status" aria-live="polite">
        <span className="hierarchy-step">
          <Network size={13} /> {coordenacaoSel ? coordenacoes.find((c) => c.id === coordenacaoSel)?.nome : 'Todas as coordenações'}
        </span>
        <span className="hierarchy-arrow" aria-hidden="true">›</span>
        <span className="hierarchy-step">
          <GitBranch size={13} /> {supervisaoSel ? supervisoes.find((s) => s.id === supervisaoSel)?.nome : `${supervisoesFiltradas.length} supervisões`}
        </span>
        <span className="hierarchy-arrow" aria-hidden="true">›</span>
        <span className="hierarchy-step is-active">
          <MapPin size={13} /> {vinculosFiltrados.length} vínculos de cidade
        </span>
        {(coordenacaoSel || supervisaoSel) && (
          <button type="button" className="text-link hierarchy-reset"
            onClick={() => { setCoordenacaoSel(null); setSupervisaoSel(null); }}>
            Limpar filtro em cascata
          </button>
        )}
      </div>

      <DualPanel
        leftTitle="Coordenações"
        leftSubtitle="Clique em uma coordenação para filtrar as supervisões"
        leftBadge={<span className="badge-micro"><Network size={11} /> {coordenacoes.length}</span>}
        leftContent={
          <DataTable
            colecao="agrosphere.op.coordenacoes"
            columns={coordColumns}
            data={coordenacoes}
            searchPlaceholder="Buscar coordenação ou responsável..."
            searchFields={['nome', 'coordenador', 'localizacao']}
            selectable={false}
            defaultPageSize={6}
            onRowClick={(row) => { setCoordenacaoSel(row.id === coordenacaoSel ? null : row.id); setSupervisaoSel(null); }}
          />
        }
        rightTitle="Supervisões"
        rightSubtitle={coordenacaoSel ? `Filtradas por ${coordenacoes.find((c) => c.id === coordenacaoSel)?.nome}` : 'Todas as supervisões do estado'}
        rightBadge={<span className="badge-micro"><GitBranch size={11} /> {supervisoesFiltradas.length}</span>}
        rightContent={
          <DataTable
            colecao="agrosphere.op.supervisoes"
            columns={supColumns}
            data={supervisoesFiltradas}
            searchPlaceholder="Buscar supervisão ou supervisor..."
            searchFields={['nome', 'supervisor', 'coordenacaoNome']}
            selectable={false}
            defaultPageSize={6}
            onRowClick={(row) => setSupervisaoSel(row.id === supervisaoSel ? null : row.id)}
          />
        }
      />

      <div className="hierarchy-vinculos-block">
        <div className="hierarchy-vinculos-head">
          <div>
            <h3>Vínculos Cidade / Supervisão</h3>
            <p>{supervisaoSel ? 'Cidades atendidas pela supervisão selecionada.' : 'Selecione uma supervisão para filtrar as cidades vinculadas.'}</p>
          </div>
           <Button size="sm" onClick={() => setIsAddOpen(true)}><Plus size={15} />{modoModal === 'vinculo' ? 'Novo v\u00ednculo' : modoModal === 'supervisao' ? 'Nova supervis\u00e3o' : 'Nova coordena\u00e7\u00e3o'}</Button>
        </div>
        <DataTable
          colecao="agrosphere.op.vinculos"
          columns={vinculoColumns}
          data={vinculosFiltrados}
          searchPlaceholder="Buscar cidade, UF ou tipo de local..."
          searchFields={['cidade', 'uf', 'tipoLocal', 'supervisaoNome']}
          selectable={false}
          defaultPageSize={8}
        />
      </div>

      <Modal open={isAddOpen} onClose={() => setIsAddOpen(false)}
        title={modoModal === 'vinculo' ? 'Novo vínculo cidade/supervisão' : modoModal === 'supervisao' ? 'Nova supervisão' : 'Nova coordenação'}
        description="Coordenação, supervisão e cidade."
        footer={<><Button variant="secondary" onClick={() => setIsAddOpen(false)}>Cancelar</Button><Button type="submit" form="malha-form">Salvar</Button></>}>
        <form id="malha-form" onSubmit={submitAdd} className="generic-form">
          <div className="form-group"><label htmlFor="mnome">{modoModal === 'vinculo' ? 'Cidade' : 'Nome'}</label>
            <input id="mnome" data-autofocus value={formNome} onChange={(e) => setFormNome(e.target.value)}
              placeholder={modoModal === 'vinculo' ? 'Ex: RIO VERDE - GO' : 'Ex: FOB MT4'} required /></div>
          <div className="form-group"><label htmlFor="mresp">Responsável / Supervisor</label>
            <input id="mresp" value={formResponsavel} onChange={(e) => setFormResponsavel(e.target.value)} placeholder="Nome do responsável" required={modoModal === 'coordenacao'} /></div>
          <div className="form-row">
            <div className="form-group"><label htmlFor="muf">UF</label>
              <select id="muf" value={formUf} onChange={(e) => setFormUf(e.target.value)}>
                {['MT', 'MS', 'GO', 'PR', 'RS', 'SC', 'MG', 'DF', 'TO', 'PA'].map((u) => <option key={u} value={u}>{u}</option>)}
              </select></div>
            <div className="form-group"><label htmlFor="mtel">Telefone</label>
              <input id="mtel" value={formTelefone} onChange={(e) => setFormTelefone(e.target.value)} placeholder="(66) 0000-0000" /></div>
          </div>
          {modoModal === 'vinculo' && (
            <div className="form-group"><label htmlFor="mtipo">Tipo do local</label>
              <select id="mtipo" value={formTipo} onChange={(e) => setFormTipo(e.target.value)}>
                {['Armazém / Silo', 'Fazenda', 'Transbordo - Terminal', 'Barraca', 'Troca de Nota'].map((t) => <option key={t} value={t}>{t}</option>)}
              </select></div>
          )}
        </form>
      </Modal>
    </div>
  );
}

/* ============================================================
 * LOCAIS DE SERVIÇO
 * ============================================================ */

export function LocaisServicoPanel() {
  const { locaisServico, tiposLocal, addLocalServico, addTipoLocal, supervisoes } = useOperacao();
  const { toast } = useToast();
  const [tipoSel, setTipoSel] = useState<string | null>(null);
  const [isLocalOpen, setIsLocalOpen] = useState(false);
  const [isTipoOpen, setIsTipoOpen] = useState(false);
  const [lNome, setLNome] = useState('');
  const [lTel, setLTel] = useState('');
  const [lTipo, setLTipo] = useState('');
  const [lLoc, setLLoc] = useState('');
  const [lUf, setLUf] = useState('MT');
  const [lDist, setLDist] = useState('0');
  const [lSup, setLSup] = useState('');
  const [tNome, setTNome] = useState('');
  const [tDesc, setTDesc] = useState('');
  const [tDist, setTDist] = useState(true);

  const locaisFiltrados = tipoSel ? locaisServico.filter((l) => l.tipo === tipoSel) : locaisServico;

  const abrirLocal = () => { setLTipo(tiposLocal[0]?.nome ?? 'Fazenda'); setLSup(supervisoes[0]?.nome ?? ''); setIsLocalOpen(true); };

  const submitLocal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lNome.trim()) return;
    addLocalServico({
      nome: lNome.trim().toUpperCase(), telefone: lTel || '(66) 3500-0000', tipo: lTipo,
      localizacao: `${lUf} - ${lLoc || 'SORRISO'}`, uf: lUf,
      distanciaMaximaKm: Number(lDist) || 0, supervisaoNome: lSup || 'SEM SUPERVISÃO',
    });
    setIsLocalOpen(false); setLNome(''); setLTel(''); setLLoc(''); setLDist('0');
    toast({ title: 'Local cadastrado', description: `${lNome.toUpperCase()} disponível para operação.` });
  };

  const submitTipo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tNome.trim()) return;
    addTipoLocal({ nome: tNome.trim(), requerDistanciaMaxima: tDist, descricao: tDesc.trim() || 'Sem descrição' });
    setIsTipoOpen(false); setTNome(''); setTDesc('');
    toast({ title: 'Tipo de local criado', description: 'Já pode ser usado nos cadastros.' });
  };

  const localColumns: ColumnDef<(typeof locaisServico)[number]>[] = [
    { key: 'nome', header: 'Nome do local', render: (r) => <span className="hierarchy-node"><Building2 size={14} className="text-accent" /><strong>{r.nome}</strong></span> },
    { key: 'telefone', header: 'Telefone', width: '150px', render: (r) => <span className="font-mono text-xs">{r.telefone}</span> },
    { key: 'tipo', header: 'Tipo', width: '170px', render: (r) => <span className="status-pill status-pill-blue">{r.tipo}</span> },
    { key: 'localizacao', header: 'Localização', width: '190px', render: (r) => <span className="text-xs text-secondary">{r.localizacao}</span> },
    {
      key: 'distanciaMaximaKm', header: 'Distância máx.', width: '140px', align: 'right',
      render: (r) => r.distanciaMaximaKm > 0
        ? <span className="font-mono text-xs">{r.distanciaMaximaKm} km</span>
        : <span className="text-muted text-xs">—</span>,
    },
  ];

  const tipoColumns: ColumnDef<(typeof tiposLocal)[number]>[] = [
    { key: 'nome', header: 'Tipo do local', render: (r) => <strong className="text-text font-medium text-xs">{r.nome}</strong> },
    {
      key: 'requerDistanciaMaxima', header: 'Exige distância', width: '140px',
      render: (r) => <span className={`status-pill ${r.requerDistanciaMaxima ? 'status-pill-accent' : 'status-pill-neutral'}`}>{r.requerDistanciaMaxima ? 'Sim' : 'Não'}</span>,
    },
  ];

  return (
    <>
      <DualPanel
        leftTitle="Locais de Serviço"
        leftSubtitle={tipoSel ? `Filtrado por ${tipoSel}` : 'Bases, fazendas e terminais em operação'}
        leftBadge={<span className="badge-micro"><Building2 size={11} /> {locaisFiltrados.length} locais</span>}
        leftContent={
          <>
            <div className="panel-inline-action">
              <Button size="sm" onClick={abrirLocal}><Plus size={14} /> Novo local</Button>
            </div>
            <DataTable
              colecao="agrosphere.op.locais"
              columns={localColumns}
              data={locaisFiltrados}
              searchPlaceholder="Buscar local, telefone ou localização..."
              searchFields={['nome', 'telefone', 'localizacao', 'tipo', 'supervisaoNome']}
              selectable={false}
              defaultPageSize={8}
              onRowClick={(row) => setTipoSel(row.tipo === tipoSel ? null : row.tipo)}
            />
          </>
        }
        rightTitle="Tipos de Local de Serviço"
        rightSubtitle="Classificação operacional dos pontos de atendimento"
        rightBadge={<span className="badge-micro"><LayoutGrid size={11} /> {tiposLocal.length} tipos</span>}
        rightContent={
          <>
            <div className="panel-inline-action">
              <Button size="sm" variant="secondary" onClick={() => setIsTipoOpen(true)}><Plus size={14} /> Novo tipo</Button>
            </div>
            <DataTable
              colecao="agrosphere.op.tipos-local"
              columns={tipoColumns}
              data={tiposLocal}
              searchPlaceholder="Buscar tipo..."
              searchFields={['nome', 'descricao']}
              selectable={false}
              defaultPageSize={8}
              onRowClick={(row) => setTipoSel(row.nome === tipoSel ? null : row.nome)}
            />
          </>
        }
        activeRelationNotice={tipoSel ? `Exibindo apenas locais do tipo "${tipoSel}". Clique novamente para limpar.` : undefined}
      />

      <Modal open={isLocalOpen} onClose={() => setIsLocalOpen(false)} title="Novo local de serviço"
        description="Base, fazenda ou terminal onde a operação será executada."
        footer={<><Button variant="secondary" onClick={() => setIsLocalOpen(false)}>Cancelar</Button><Button type="submit" form="local-form">Salvar local</Button></>}>
        <form id="local-form" onSubmit={submitLocal} className="generic-form">
          <div className="form-group"><label htmlFor="lnome">Nome do local</label>
            <input id="lnome" data-autofocus value={lNome} onChange={(e) => setLNome(e.target.value)} placeholder="Ex: COOPERATIVA SICÍLIA" required /></div>
          <div className="form-row">
            <div className="form-group"><label htmlFor="ltel">Telefone</label>
              <input id="ltel" value={lTel} onChange={(e) => setLTel(e.target.value)} placeholder="(66) 3500-0000" /></div>
            <div className="form-group"><label htmlFor="ltipo">Tipo</label>
              <select id="ltipo" value={lTipo} onChange={(e) => setLTipo(e.target.value)}>
                {tiposLocal.map((t) => <option key={t.id} value={t.nome}>{t.nome}</option>)}
              </select></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label htmlFor="luf">UF</label>
              <select id="luf" value={lUf} onChange={(e) => setLUf(e.target.value)}>
                {['MT', 'MS', 'GO', 'PR', 'RS', 'SC', 'MG', 'DF'].map((u) => <option key={u} value={u}>{u}</option>)}
              </select></div>
            <div className="form-group"><label htmlFor="lloc">Cidade</label>
              <input id="lloc" value={lLoc} onChange={(e) => setLLoc(e.target.value)} placeholder="Ex: SORRISO" /></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label htmlFor="ldist">Distância máxima (km)</label>
              <input id="ldist" type="number" min="0" value={lDist} onChange={(e) => setLDist(e.target.value)} /></div>
            <div className="form-group"><label htmlFor="lsup">Supervisão</label>
              <select id="lsup" value={lSup} onChange={(e) => setLSup(e.target.value)}>
                <option value="">Selecione...</option>
                {supervisoes.map((s) => <option key={s.id} value={s.nome}>{s.nome}</option>)}
              </select></div>
          </div>
        </form>
      </Modal>

      <Modal open={isTipoOpen} onClose={() => setIsTipoOpen(false)} title="Novo tipo de local" size="sm"
        footer={<><Button variant="secondary" onClick={() => setIsTipoOpen(false)}>Cancelar</Button><Button type="submit" form="tipo-local-form">Salvar tipo</Button></>}>
        <form id="tipo-local-form" onSubmit={submitTipo} className="generic-form">
          <div className="form-group"><label htmlFor="tnome">Nome do tipo</label>
            <input id="tnome" data-autofocus value={tNome} onChange={(e) => setTNome(e.target.value)} placeholder="Ex: Porto Hidroviário" required /></div>
          <div className="form-group"><label htmlFor="tdesc">Descrição</label>
            <input id="tdesc" value={tDesc} onChange={(e) => setTDesc(e.target.value)} placeholder="Uso operacional do tipo" /></div>
          <label className="checkbox-field-wrap">
            <input type="checkbox" checked={tDist} onChange={(e) => setTDist(e.target.checked)} />
            <span>Exige distância máxima cadastrada</span>
          </label>
        </form>
      </Modal>
    </>
  );
}

/* ============================================================
 * MÓDULO INTEGRA
 * ============================================================ */

export function IntegraPanel() {
  const { tiposArquivo, tiposPendencia, addTipoArquivo, addTipoPendencia } = useOperacao();
  const { toast } = useToast();
  const [emissor, setEmissor] = useState<'Todos' | 'Cliente / Transportadora' | 'Classificador'>('Todos');
  const [categoria, setCategoria] = useState<'Todas' | 'Filial' | 'Classificadora' | 'Logística'>('Todas');
  const [isArqOpen, setIsArqOpen] = useState(false);
  const [isPendOpen, setIsPendOpen] = useState(false);
  const [aNome, setANome] = useState('');
  const [aQuem, setAQuem] = useState<'Cliente / Transportadora' | 'Classificador'>('Cliente / Transportadora');
  const [aAgenda, setAAgenda] = useState(false);
  const [pDesc, setPDesc] = useState('');
  const [pCat, setPCat] = useState<'Filial' | 'Classificadora' | 'Logística'>('Filial');
  const [pPrazo, setPPrazo] = useState('24');

  const arqFiltrados = emissor === 'Todos' ? tiposArquivo : tiposArquivo.filter((a) => a.quemPodeEnviar === emissor || a.quemPodeEnviar === 'Ambos');
  const pendFiltradas = categoria === 'Todas' ? tiposPendencia : tiposPendencia.filter((p) => p.categoria === categoria);

  const submitArq = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aNome.trim()) return;
    addTipoArquivo({ nome: aNome.trim(), quemPodeEnviar: aQuem, permiteAgendamento: aAgenda, obrigatorio: false });
    setIsArqOpen(false); setANome('');
    toast({ title: 'Tipo de arquivo criado', description: 'Disponível no Módulo Integra.' });
  };

  const submitPend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pDesc.trim()) return;
    addTipoPendencia({ descricao: pDesc.trim(), categoria: pCat, prazoHoras: Number(pPrazo) || 24 });
    setIsPendOpen(false); setPDesc('');
    toast({ title: 'Tipo de pendência criado', description: 'Já pode ser selecionado nos lançamentos.' });
  };

  const arqColumns: ColumnDef<(typeof tiposArquivo)[number]>[] = [
    { key: 'nome', header: 'Tipo de documento', render: (r) => <strong className="text-text font-medium text-xs">{r.nome}</strong> },
    {
      key: 'quemPodeEnviar', header: 'Quem pode enviar', width: '210px',
      render: (r) => <span className={`status-pill ${r.quemPodeEnviar === 'Classificador' ? 'status-pill-accent' : 'status-pill-blue'}`}>{r.quemPodeEnviar}</span>,
    },
    {
      key: 'permiteAgendamento', header: 'Agendamento', width: '130px',
      render: (r) => <span className={`status-pill ${r.permiteAgendamento ? 'status-pill-accent' : 'status-pill-neutral'}`}>{r.permiteAgendamento ? 'Sim' : 'Não'}</span>,
    },
  ];

  const pendColumns: ColumnDef<(typeof tiposPendencia)[number]>[] = [
    { key: 'descricao', header: 'Pendência', render: (r) => <strong className="text-text font-medium text-xs">{r.descricao}</strong> },
    {
      key: 'categoria', header: 'Categoria', width: '160px',
      render: (r) => <span className={`status-pill ${r.categoria === 'Logística' ? 'status-pill-accent' : r.categoria === 'Filial' ? 'status-pill-blue' : 'status-pill-amber'}`}>{r.categoria}</span>,
    },
    {
      key: 'prazoHoras', header: 'Prazo', width: '120px', align: 'right',
      render: (r) => <span className="font-mono text-xs">{r.prazoHoras}h</span>,
    },
  ];

  return (
    <>
      <DualPanel
        leftTitle="Tipos de Arquivo"
        leftSubtitle="Documentos aceitos no Módulo Integra"
        leftBadge={<span className="badge-micro"><Users size={11} /> {arqFiltrados.length} tipos</span>}
        leftContent={
          <>
            <div className="integra-filter-row">
              {(['Todos', 'Cliente / Transportadora', 'Classificador'] as const).map((opt) => (
                <button key={opt} type="button" onClick={() => setEmissor(opt)}
                  className={`filter-chip ${emissor === opt ? 'filter-chip-selected' : ''}`}>{opt}</button>
              ))}
            </div>
            <div className="panel-inline-action">
              <Button size="sm" onClick={() => setIsArqOpen(true)}><Plus size={14} /> Novo tipo</Button>
            </div>
            <DataTable colecao="agrosphere.op.tipos-arquivo" columns={arqColumns} data={arqFiltrados} searchPlaceholder="Buscar tipo de arquivo..."
              searchFields={['nome', 'quemPodeEnviar']} selectable={false} defaultPageSize={8} />
          </>
        }
        rightTitle="Tipos de Pendências"
        rightSubtitle="Motivos de bloqueio no fluxo documental"
        rightBadge={<span className="badge-micro"><Phone size={11} /> {pendFiltradas.length}</span>}
        rightContent={
          <>
            <div className="integra-filter-row">
              {(['Todas', 'Filial', 'Classificadora', 'Logística'] as const).map((opt) => (
                <button key={opt} type="button" onClick={() => setCategoria(opt)}
                  className={`filter-chip ${categoria === opt ? 'filter-chip-selected' : ''}`}>{opt}</button>
              ))}
            </div>
            <div className="panel-inline-action">
              <Button size="sm" onClick={() => setIsPendOpen(true)}><Plus size={14} /> Nova pendência</Button>
            </div>
            <DataTable colecao="agrosphere.op.tipos-pendencia" columns={pendColumns} data={pendFiltradas} searchPlaceholder="Buscar pendência..."
              searchFields={['descricao', 'categoria']} selectable={false} defaultPageSize={8} />
          </>
        }
      />

      <Modal open={isArqOpen} onClose={() => setIsArqOpen(false)} title="Novo tipo de arquivo" size="sm"
        footer={<><Button variant="secondary" onClick={() => setIsArqOpen(false)}>Cancelar</Button><Button type="submit" form="arq-form">Salvar</Button></>}>
        <form id="arq-form" onSubmit={submitArq} className="generic-form">
          <div className="form-group"><label htmlFor="anome">Nome do documento</label>
            <input id="anome" data-autofocus value={aNome} onChange={(e) => setANome(e.target.value)} placeholder="Ex: Laudo Fitossanitário" required /></div>
          <div className="form-group"><label htmlFor="aquem">Quem pode enviar</label>
            <select id="aquem" value={aQuem} onChange={(e) => setAQuem(e.target.value as typeof aQuem)}>
              <option value="Cliente / Transportadora">Cliente / Transportadora</option>
              <option value="Classificador">Classificador</option>
            </select></div>
          <label className="checkbox-field-wrap">
            <input type="checkbox" checked={aAgenda} onChange={(e) => setAAgenda(e.target.checked)} />
            <span>Permite agendamento de entrega</span>
          </label>
        </form>
      </Modal>

      <Modal open={isPendOpen} onClose={() => setIsPendOpen(false)} title="Novo tipo de pendência" size="sm"
        footer={<><Button variant="secondary" onClick={() => setIsPendOpen(false)}>Cancelar</Button><Button type="submit" form="pend-form">Salvar</Button></>}>
        <form id="pend-form" onSubmit={submitPend} className="generic-form">
          <div className="form-group"><label htmlFor="pdesc">Descrição</label>
            <input id="pdesc" data-autofocus value={pDesc} onChange={(e) => setPDesc(e.target.value)} placeholder="Ex: Aguardando - CT-e assinada" required /></div>
          <div className="form-row">
            <div className="form-group"><label htmlFor="pcat">Categoria</label>
              <select id="pcat" value={pCat} onChange={(e) => setPCat(e.target.value as typeof pCat)}>
                <option value="Filial">Filial</option><option value="Classificadora">Classificadora</option><option value="Logística">Logística</option>
              </select></div>
            <div className="form-group"><label htmlFor="pprazo">Prazo (horas)</label>
              <input id="pprazo" type="number" min="1" value={pPrazo} onChange={(e) => setPPrazo(e.target.value)} /></div>
          </div>
        </form>
      </Modal>
    </>
  );
}

/* ============================================================
 * PRODUTORES
 * ============================================================ */

export function ProdutoresPanel() {
  const { produtores, addProdutor, toggleProdutor } = useOperacao();
  const { toast } = useToast();
  const [doc, setDoc] = useState('');
  const [nome, setNome] = useState('');
  const [tel, setTel] = useState('');
  const [cidade, setCidade] = useState('');
  const [uf, setUf] = useState('MT');
  const [isOpen, setIsOpen] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || !doc.trim()) return;
    addProdutor({ documento: doc, tipoDocumento: doc.replace(/\D/g, '').length > 11 ? 'CNPJ' : 'CPF', nome: nome.trim().toUpperCase(), telefone: tel, cidade: cidade.toUpperCase(), uf, ativo: true });
    setIsOpen(false); setDoc(''); setNome(''); setTel(''); setCidade('');
    toast({ title: 'Produtor cadastrado', description: 'Base de produtores atualizada.' });
  };

  const columns: ColumnDef<(typeof produtores)[number]>[] = [
    { key: 'nome', header: 'Produtor / razão social', render: (r) => <span className="hierarchy-node"><UserRoundCog size={14} className="text-accent" /><strong>{r.nome}</strong></span> },
    { key: 'documento', header: 'CPF / CNPJ', width: '180px', render: (r) => <span className="font-mono text-xs">{r.documento}</span> },
    { key: 'tipoDocumento', header: 'Tipo', width: '90px', render: (r) => <span className={`status-pill ${r.tipoDocumento === 'CPF' ? 'status-pill-blue' : 'status-pill-neutral'}`}>{r.tipoDocumento}</span> },
    { key: 'telefone', header: 'Telefone', width: '160px', render: (r) => <span className="font-mono text-xs">{r.telefone}</span> },
    { key: 'cidade', header: 'Localização', width: '170px', render: (r) => <span className="text-xs text-secondary"><span className="uf-badge">{r.uf}</span> {r.cidade}</span> },
    {
      key: 'ativo', header: 'Situação', width: '120px',
      render: (r) => (
        <button type="button" className={`status-pill ${r.ativo ? 'status-pill-accent' : 'status-pill-neutral'}`}
          onClick={(e) => { e.stopPropagation(); toggleProdutor(r.id); }}>
          <span className="status-indicator-dot" />{r.ativo ? 'Ativo' : 'Inativo'}
        </button>
      ),
    },
  ];

  return (
    <>
      <div className="produtores-shell">
        <div className="produtores-toolbar">
          <p className="produtores-note">
            <UserRoundCog size={14} className="text-accent" />
            O CPF/CNPJ é formatado automaticamente conforme o número digitado.
          </p>
          <Button size="sm" onClick={() => setIsOpen(true)}><Plus size={15} /> Novo produtor</Button>
        </div>
        <DataTable
          colecao="agrosphere.op.produtores"
          columns={columns}
          data={produtores}
          searchPlaceholder="Buscar por nome, CPF/CNPJ ou cidade..."
          searchFields={['nome', 'documento', 'cidade', 'telefone']}
          onRowClick={(row) => toggleProdutor(row.id)}
        />
      </div>

      <Modal open={isOpen} onClose={() => setIsOpen(false)} title="Novo produtor"
        description="Cadastro simplificado de produtor / origem da safra."
        footer={<><Button variant="secondary" onClick={() => setIsOpen(false)}>Cancelar</Button><Button type="submit" form="produtor-form">Salvar produtor</Button></>}>
        <form id="produtor-form" onSubmit={submit} className="generic-form">
          <div className="form-group"><label htmlFor="pdoc">CPF ou CNPJ</label>
            <input id="pdoc" data-autofocus value={doc}
              onChange={(e) => setDoc(e.target.value.replace(/\D/g, '').length > 11 ? maskCnpj(e.target.value) : maskCpf(e.target.value))}
              placeholder="000.000.000-00 ou 00.000.000/0000-00" required /></div>
          <div className="form-group"><label htmlFor="pnome">Nome / Razão Social</label>
            <input id="pnome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: JOÃO BATISTA DA SILVA" required /></div>
          <div className="form-row">
            <div className="form-group"><label htmlFor="ptel">Telefone</label>
              <input id="ptel" value={tel} onChange={(e) => setTel(maskPhone(e.target.value))} placeholder="(66) 99999-0000" /></div>
            <div className="form-group"><label htmlFor="puf">UF</label>
              <select id="puf" value={uf} onChange={(e) => setUf(e.target.value)}>
                {['MT', 'MS', 'GO', 'PR', 'RS', 'SC', 'MG', 'DF'].map((u) => <option key={u} value={u}>{u}</option>)}
              </select></div>
          </div>
          <div className="form-group"><label htmlFor="pcid">Cidade</label>
            <input id="pcid" value={cidade} onChange={(e) => setCidade(e.target.value)} placeholder="Ex: SORRISO" /></div>
        </form>
      </Modal>
    </>
  );
}

/* ============================================================
 * PRODUTOS × TIPOS DE PRODUTO
 * ============================================================ */

export function ProdutosPanel() {
  const { produtos, tiposProduto, addProduto, addTipoProduto } = useOperacao();
  const { toast } = useToast();
  const [tipoSel, setTipoSel] = useState<string | null>(null);
  const [isProdOpen, setIsProdOpen] = useState(false);
  const [isTipoOpen, setIsTipoOpen] = useState(false);
  const [pNome, setPNome] = useState('');
  const [pTipo, setPTipo] = useState('');
  const [tNome, setTNome] = useState('');
  const [tDesc, setTDesc] = useState('');
  const [tCert, setTCert] = useState(false);

  const produtosFiltrados = tipoSel ? produtos.filter((p) => p.tipoId === tipoSel) : produtos;

  const submitProduto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pNome.trim()) return;
    addProduto({ nome: pNome.trim(), tipoId: pTipo || null, padrao: false });
    setIsProdOpen(false); setPNome('');
    toast({ title: 'Produto cadastrado', description: `${pNome} disponível nos lançamentos.` });
  };

  const submitTipo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tNome.trim()) return;
    addTipoProduto({ nome: tNome.trim(), descricao: tDesc.trim(), exigeCertificacao: tCert });
    setIsTipoOpen(false); setTNome(''); setTDesc('');
    toast({ title: 'Tipo de produto criado', description: 'Pronto para classificar produtos.' });
  };

  const prodColumns: ColumnDef<(typeof produtos)[number]>[] = [
    {
      key: 'nome', header: 'Produto', render: (r) => (
        <span className="hierarchy-node"><LayoutGrid size={14} className="text-accent" /><strong>{r.nome}</strong>{r.padrao && <span className="default-flag">Padrão</span>}</span>
      ),
    },
    {
      key: 'tipoId', header: 'Tipo', width: '200px',
      render: (r) => r.tipoId
        ? <span className="status-pill status-pill-blue">{tiposProduto.find((t) => t.id === r.tipoId)?.nome ?? '—'}</span>
        : <span className="text-muted text-xs">Sem tipo</span>,
    },
  ];

  const tipoColumns: ColumnDef<(typeof tiposProduto)[number]>[] = [
    { key: 'nome', header: 'Tipo de produto', render: (r) => <strong className="text-text font-medium text-xs">{r.nome}</strong> },
    {
      key: 'exigeCertificacao', header: 'Certificação', width: '140px',
      render: (r) => <span className={`status-pill ${r.exigeCertificacao ? 'status-pill-amber' : 'status-pill-neutral'}`}>{r.exigeCertificacao ? 'Exigida' : 'Dispensada'}</span>,
    },
  ];

  return (
    <>
      <DualPanel
        leftTitle="Produtos"
        leftSubtitle={tipoSel ? `Filtrado por ${tiposProduto.find((t) => t.id === tipoSel)?.nome}` : 'Grãos e insumos inspecionados'}
        leftBadge={<span className="badge-micro"><LayoutGrid size={11} /> {produtosFiltrados.length}</span>}
        leftContent={
          <>
            <div className="panel-inline-action">
              <Button size="sm" onClick={() => { setPTipo(tiposProduto[0]?.id ?? ''); setIsProdOpen(true); }}><Plus size={14} /> Novo produto</Button>
            </div>
            <DataTable colecao="agrosphere.op.produtos" columns={prodColumns} data={produtosFiltrados} searchPlaceholder="Buscar produto..."
              searchFields={['nome']} selectable={false} defaultPageSize={8}
              onRowClick={(row) => setTipoSel(row.tipoId && row.tipoId === tipoSel ? null : row.tipoId)} />
          </>
        }
        rightTitle="Tipos de Produto"
        rightSubtitle="Classificação comercial e certificação exigida"
        rightBadge={<span className="badge-micro"><LayoutGrid size={11} /> {tiposProduto.length} tipos</span>}
        rightContent={
          <>
            <div className="panel-inline-action">
              <Button size="sm" variant="secondary" onClick={() => setIsTipoOpen(true)}><Plus size={14} /> Novo tipo</Button>
            </div>
            <DataTable colecao="agrosphere.op.tipos-produto" columns={tipoColumns} data={tiposProduto} searchPlaceholder="Buscar tipo..."
              searchFields={['nome', 'descricao']} selectable={false} defaultPageSize={8}
              onRowClick={(row) => setTipoSel(row.id === tipoSel ? null : row.id)} />
          </>
        }
      />

      <Modal open={isProdOpen} onClose={() => setIsProdOpen(false)} title="Novo produto" size="sm"
        footer={<><Button variant="secondary" onClick={() => setIsProdOpen(false)}>Cancelar</Button><Button type="submit" form="prod-form">Salvar</Button></>}>
        <form id="prod-form" onSubmit={submitProduto} className="generic-form">
          <div className="form-group"><label htmlFor="pprod">Nome do produto</label>
            <input id="pprod" data-autofocus value={pNome} onChange={(e) => setPNome(e.target.value)} placeholder="Ex: Trigo" required /></div>
          <div className="form-group"><label htmlFor="ptip">Tipo</label>
            <select id="ptip" value={pTipo} onChange={(e) => setPTipo(e.target.value)}>
              <option value="">Sem tipo</option>
              {tiposProduto.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
            </select></div>
        </form>
      </Modal>

      <Modal open={isTipoOpen} onClose={() => setIsTipoOpen(false)} title="Novo tipo de produto" size="sm"
        footer={<><Button variant="secondary" onClick={() => setIsTipoOpen(false)}>Cancelar</Button><Button type="submit" form="tprod-form">Salvar</Button></>}>
        <form id="tprod-form" onSubmit={submitTipo} className="generic-form">
          <div className="form-group"><label htmlFor="tn">Nome do tipo</label>
            <input id="tn" data-autofocus value={tNome} onChange={(e) => setTNome(e.target.value)} placeholder="Ex: Certificado" required /></div>
          <div className="form-group"><label htmlFor="td">Descrição</label>
            <input id="td" value={tDesc} onChange={(e) => setTDesc(e.target.value)} placeholder="Observação comercial" /></div>
          <label className="checkbox-field-wrap">
            <input type="checkbox" checked={tCert} onChange={(e) => setTCert(e.target.checked)} />
            <span>Exige certificação</span>
          </label>
        </form>
      </Modal>
    </>
  );
}

/* ============================================================
 * TRANSPORTADORAS
 * ============================================================ */

export function TransportadorasPanel() {
  const { transportadoras, addTransportadora } = useOperacao();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [nome, setNome] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [contato, setContato] = useState('');
  const [tel, setTel] = useState('');
  const [telContato, setTelContato] = useState('');
  const [regiao, setRegiao] = useState('Centro-Oeste');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || !cnpj.trim()) return;
    addTransportadora({ nome: nome.trim().toUpperCase(), cnpj, contato: contato.trim(), telefone: tel, telefoneContato: telContato, regiao, status: 'Ativa' });
    setIsOpen(false); setNome(''); setCnpj(''); setContato(''); setTel(''); setTelContato('');
    toast({ title: 'Transportadora cadastrada', description: 'Disponível para agendamentos.' });
  };

  const columns: ColumnDef<(typeof transportadoras)[number]>[] = [
    { key: 'nome', header: 'Transportadora', render: (r) => <strong className="text-text font-medium text-xs">{r.nome}</strong> },
    { key: 'cnpj', header: 'CNPJ', width: '190px', render: (r) => <span className="font-mono text-xs">{r.cnpj}</span> },
    { key: 'contato', header: 'Contato', width: '180px', render: (r) => <span className="text-xs">{r.contato || '—'}</span> },
    { key: 'telefone', header: 'Telefone', width: '150px', render: (r) => <span className="font-mono text-xs">{r.telefone}</span> },
    { key: 'telefoneContato', header: 'Tel. do contato', width: '160px', render: (r) => <span className="font-mono text-xs">{r.telefoneContato || '—'}</span> },
    { key: 'regiao', header: 'Região', width: '150px', render: (r) => <span className="status-pill status-pill-blue">{r.regiao}</span> },
  ];

  const modal = (
    <Modal open={isOpen} onClose={() => setIsOpen(false)} title="Nova transportadora"
      footer={<><Button variant="secondary" onClick={() => setIsOpen(false)}>Cancelar</Button><Button type="submit" form="transp-form">Salvar</Button></>}>
      <form id="transp-form" onSubmit={submit} className="generic-form">
        <div className="form-group"><label htmlFor="tn">Razão social</label>
          <input id="tn" data-autofocus value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: TRANSPORTADORA EXEMPLO LTDA" required /></div>
        <div className="form-group"><label htmlFor="tc">CNPJ</label>
          <input id="tc" value={cnpj} onChange={(e) => setCnpj(maskCnpj(e.target.value))} placeholder="00.000.000/0000-00" required /></div>
        <div className="form-row">
          <div className="form-group"><label htmlFor="tcont">Contato</label>
            <input id="tcont" value={contato} onChange={(e) => setContato(e.target.value)} placeholder="Nome do contato" /></div>
          <div className="form-group"><label htmlFor="ttel">Telefone</label>
            <input id="ttel" value={tel} onChange={(e) => setTel(maskPhone(e.target.value))} placeholder="(66) 3500-0000" /></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label htmlFor="ttc">Tel. do contato</label>
            <input id="ttc" value={telContato} onChange={(e) => setTelContato(maskPhone(e.target.value))} placeholder="(66) 99999-0000" /></div>
          <div className="form-group"><label htmlFor="treg">Região de atuação</label>
            <select id="treg" value={regiao} onChange={(e) => setRegiao(e.target.value)}>
              {['Centro-Oeste', 'Norte', 'Nordeste', 'Sudeste', 'Sul'].map((r) => <option key={r} value={r}>{r}</option>)}
            </select></div>
        </div>
      </form>
    </Modal>
  );

  if (!transportadoras.length) {
    return (
      <>
        <div className="transportadoras-empty">
          <div className="transportadoras-empty-card">
            <div className="state-icon"><Users size={28} /></div>
            <h3>Nenhuma transportadora cadastrada</h3>
            <p>Cadastre as transportadoras parceiras para agilizar agendamentos de coleta e embarque diretamente no Módulo Integra.</p>
            <Button onClick={() => setIsOpen(true)}><Plus size={16} /> Cadastrar transportadora</Button>
          </div>
        </div>
        {modal}
      </>
    );
  }

  return (
    <div className="transportadoras-shell">
      <div className="produtores-toolbar">
        <p className="produtores-note"><Users size={14} className="text-accent" /> CNPJ formatado automaticamente.</p>
        <Button size="sm" onClick={() => setIsOpen(true)}><Plus size={15} /> Nova transportadora</Button>
      </div>
      <DataTable colecao="agrosphere.op.transportadoras" columns={columns} data={transportadoras} searchPlaceholder="Buscar transportadora, CNPJ ou região..."
        searchFields={['nome', 'cnpj', 'contato', 'regiao']} defaultPageSize={10} />
      {modal}
    </div>
  );
}

/* ============================================================
 * RESULTADOS DE AUDITORIAS
 * ============================================================ */

export function ResultadosAuditoriaPanel() {
  const { resultadosAuditoria, toggleResultadoValor, addResultadoAuditoria } = useOperacao();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [nome, setNome] = useState('');
  const [cat, setCat] = useState<'Qualidade' | 'Operacional' | 'Financeira'>('Qualidade');
  const [precisa, setPrecisa] = useState(true);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) return;
    addResultadoAuditoria({ nome: nome.trim(), precisaValor: precisa, categoria: cat });
    setIsOpen(false); setNome('');
    toast({ title: 'Resultado cadastrado', description: 'Disponível nos lançamentos de auditoria.' });
  };

  const columns: ColumnDef<(typeof resultadosAuditoria)[number]>[] = [
    { key: 'nome', header: 'Resultado', render: (r) => <strong className="text-text font-medium text-xs">{r.nome}</strong> },
    {
      key: 'categoria', header: 'Categoria', width: '160px',
      render: (r) => <span className={`status-pill ${r.categoria === 'Qualidade' ? 'status-pill-accent' : r.categoria === 'Operacional' ? 'status-pill-blue' : 'status-pill-amber'}`}>{r.categoria}</span>,
    },
    {
      key: 'precisaValor', header: 'Precisa de valor?', width: '160px',
      render: (r) => (
        <div onClick={(e) => e.stopPropagation()} title="Define se o lançamento exige valor monetário">
          <button type="button" role="switch" aria-checked={r.precisaValor} aria-label={`Precisa de valor: ${r.nome}`}
            className={`toggle ${r.precisaValor ? 'toggle-checked' : ''}`} onClick={() => toggleResultadoValor(r.id)}>
            <span className="toggle-thumb" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="resultados-shell">
      <div className="produtores-toolbar">
        <p className="produtores-note"><Users size={14} className="text-accent" />
          Ative ou desative a exigência de valor direto na listagem.</p>
        <Button size="sm" onClick={() => setIsOpen(true)}><Plus size={15} /> Novo resultado</Button>
      </div>
      <DataTable colecao="agrosphere.op.resultados" columns={columns} data={resultadosAuditoria} searchPlaceholder="Buscar resultado ou categoria..."
        searchFields={['nome', 'categoria']} defaultPageSize={12} />
      <Modal open={isOpen} onClose={() => setIsOpen(false)} title="Novo resultado de auditoria" size="sm"
        footer={<><Button variant="secondary" onClick={() => setIsOpen(false)}>Cancelar</Button><Button type="submit" form="res-form">Salvar</Button></>}>
        <form id="res-form" onSubmit={submit} className="generic-form">
          <div className="form-group"><label htmlFor="rn">Descrição</label>
            <input id="rn" data-autofocus value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Reclassificado" required /></div>
          <div className="form-group"><label htmlFor="rc">Categoria</label>
            <select id="rc" value={cat} onChange={(e) => setCat(e.target.value as typeof cat)}>
              <option value="Qualidade">Qualidade</option><option value="Operacional">Operacional</option><option value="Financeira">Financeira</option>
            </select></div>
          <label className="checkbox-field-wrap">
            <input type="checkbox" checked={precisa} onChange={(e) => setPrecisa(e.target.checked)} />
            <span>Exige valor monetário no lançamento</span>
          </label>
        </form>
      </Modal>
    </div>
  );
}
