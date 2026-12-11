import { useState } from 'react';
import { Check, Copy, Leaf, Plus, Rss, ShieldAlert, ShieldCheck, Sparkles, Trash2, TriangleAlert, Wrench } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { DataTable } from '../../components/ui/data-table/data-table';
import { Modal } from '../../components/ui/modal';
import { ConfirmDialog } from '../../components/ui/confirm-dialog';
import { useOperacao } from '../../providers/operacao-provider';
import { useToast } from '../../providers/toast-provider';
import {
  CLASSES_SEMENTE,
  FASES_SERVICO,
  RISCOS_SEMENTE,
  TIPOS_SERVICO,
  UNIDADES_COBRANCA,
  isTagValida,
  type SementeRestritivaRecord,
  type ServicoRecord,
  type TagPedagioRecord
} from '../../data/operacao-data';
import type { ColumnDef, TableFilterConfig } from '../../types/data-grid';
import { plural, qtd } from '../../utils/plural';

/* ============================================================
 * SEMENTES RESTRITIVAS
 * ============================================================ */

export function SementesPanel() {
  const { sementes, addSemente, toggleSemente, removeSementes } = useOperacao();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<string[]>([]);
  const [nome, setNome] = useState('');
  const [cientifico, setCientifico] = useState('');
  const [alias, setAlias] = useState('');
  const [classe, setClasse] = useState<SementeRestritivaRecord['classe']>('Infestante');
  const [risco, setRisco] = useState<SementeRestritivaRecord['risco']>('Médio');

  const altoRisco = sementes.filter((s) => s.risco === 'Alto' && s.ativo).length;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) return;
    addSemente({
      nome: nome.trim(),
      nomeCientifico: cientifico.trim() || undefined,
      aliasPopular: alias.trim() || undefined,
      classe, risco, ativo: true,
    });
    setIsOpen(false); setNome(''); setCientifico(''); setAlias('');
    toast({ title: 'Semente restritiva cadastrada', description: `${nome.trim()} — classe ${classe}.` });
  };

  const filters: TableFilterConfig[] = [
    {
      key: 'classe', label: 'Classe',
      options: CLASSES_SEMENTE.map((c) => ({ label: c, value: c, count: sementes.filter((s) => s.classe === c).length })),
    },
    {
      key: 'risco', label: 'Nível de risco',
      options: RISCOS_SEMENTE.map((r) => ({ label: r, value: r, count: sementes.filter((s) => s.risco === r).length })),
    },
  ];

  const columns: ColumnDef<SementeRestritivaRecord>[] = [
    {
      key: 'nome', header: 'Semente / infestante',
      render: (r) => (
        <span className="hierarchy-node">
          <Leaf size={14} className="text-accent" />
          <span className="flex flex-col">
            <strong>{r.nome}</strong>
            {(r.nomeCientifico || r.aliasPopular) && (
              <small className="text-[12px] text-muted italic">
                {r.nomeCientifico}{r.nomeCientifico && r.aliasPopular ? ' · ' : ''}{r.aliasPopular ? `“${r.aliasPopular}”` : ''}
              </small>
            )}
          </span>
        </span>
      ),
    },
    {
      key: 'classe', header: 'Classe', width: '180px',
      render: (r) => <span className={`status-pill ${r.classe === 'Praga quarentenária' ? 'status-pill-amber' : r.classe === 'Contaminante' ? 'status-pill-blue' : 'status-pill-neutral'}`}>{r.classe}</span>,
    },
    {
      key: 'risco', header: 'Risco', width: '130px',
      render: (r) => (
        <span className={`status-pill ${r.risco === 'Alto' ? 'status-pill-amber' : r.risco === 'Médio' ? 'status-pill-blue' : 'status-pill-neutral'}`}>
          {r.risco === 'Alto' && <TriangleAlert size={11} />}
          {r.risco}
        </span>
      ),
    },
    {
      key: 'ocorrencias', header: 'Ocorrências', width: '130px', align: 'right',
      render: (r) => <span className="count-pill"><Sparkles size={11} />{r.ocorrencias} registros</span>,
    },
    {
      key: 'ativo', header: 'Situação', width: '115px',
      render: (r) => (
        <button type="button" className={`status-pill ${r.ativo ? 'status-pill-accent' : 'status-pill-neutral'}`}
          onClick={(e) => { e.stopPropagation(); toggleSemente(r.id); }}>
          <span className="status-indicator-dot" />{r.ativo ? 'Ativa' : 'Inativa'}
        </button>
      ),
    },
  ];

  return (
    <>
      <div className="produtores-toolbar">
        <p className="produtores-note"><Leaf size={14} className="text-accent" />
          {altoRisco} de {sementes.length} sementes classificadas como <strong className="text-warning">risco alto</strong>.</p>
        <Button size="sm" onClick={() => setIsOpen(true)}><Plus size={15} /> Nova semente</Button>
      </div>

      <DataTable<SementeRestritivaRecord>
        colecao="agrosphere.op.sementes"
        columns={columns}
        data={sementes}
        searchPlaceholder="Buscar por nome, nome científico ou apelido..."
        searchFields={['nome', 'nomeCientifico', 'aliasPopular', 'classe']}
        filters={filters}
        onRowClick={(row) => toggleSemente(row.id)}
        bulkActions={(ids) => (
          <Button variant="danger" size="sm" onClick={() => setPendingDelete(ids)}><Trash2 size={14} /> Excluir {ids.length}</Button>
        )}
      />

      <Modal open={isOpen} onClose={() => setIsOpen(false)} title="Cadastrar semente restritiva"
        description="Registre infestantes, pragas quarentenárias e contaminantes monitorados na inspeção."
        footer={<><Button variant="secondary" onClick={() => setIsOpen(false)}>Cancelar</Button><Button type="submit" form="semente-form">Salvar</Button></>}>
        <form id="semente-form" onSubmit={submit} className="generic-form">
          <div className="form-group"><label htmlFor="sname">Nome principal</label>
            <input id="sname" data-autofocus value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Capim Amargoso" required /></div>
          <div className="form-row">
            <div className="form-group"><label htmlFor="sci">Nome científico</label>
              <input id="sci" value={cientifico} onChange={(e) => setCientifico(e.target.value)} placeholder="Ex: Digitaria insularis" /></div>
            <div className="form-group"><label htmlFor="sali">Nome popular / apelido</label>
              <input id="sali" value={alias} onChange={(e) => setAlias(e.target.value)} placeholder="Ex: Capim-de-fogo" /></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label htmlFor="scla">Classe</label>
              <select id="scla" value={classe} onChange={(e) => setClasse(e.target.value as SementeRestritivaRecord['classe'])}>
                {CLASSES_SEMENTE.map((c) => <option key={c} value={c}>{c}</option>)}
              </select></div>
            <div className="form-group"><label htmlFor="sris">Nível de risco</label>
              <select id="sris" value={risco} onChange={(e) => setRisco(e.target.value as SementeRestritivaRecord['risco'])}>
                {RISCOS_SEMENTE.map((r) => <option key={r} value={r}>{r}</option>)}
              </select></div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={pendingDelete.length > 0} onClose={() => setPendingDelete([])}
        title="Excluir sementes selecionadas?"
        description={`${qtd(pendingDelete.length, 'registro')} ${plural(pendingDelete.length, 'sairá', 'sairão')} da lista de restrições.`}
        confirmLabel="Excluir" destructive
        onConfirm={() => { removeSementes(pendingDelete); setPendingDelete([]); }} />
    </>
  );
}

/* ============================================================
 * SERVIÇOS TÉCNICOS
 * ============================================================ */

export function ServicosPanel() {
  const { servicos, addServico, toggleServico, removeServicos } = useOperacao();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<string[]>([]);
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState<ServicoRecord['tipo']>('Classificação');
  const [fase, setFase] = useState<ServicoRecord['fase']>('Entrada');
  const [exigeValor, setExigeValor] = useState(true);
  const [unidade, setUnidade] = useState<(typeof UNIDADES_COBRANCA)[number]>('Por carga');

  const cobraveis = servicos.filter((s) => s.exigeValor).length;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) return;
    addServico({ nome: nome.trim().toUpperCase(), tipo, fase, exigeValor, unidadeCobranca: unidade, ativo: true });
    setIsOpen(false); setNome('');
    toast({ title: 'Serviço cadastrado', description: `${nome.trim()} disponível nos contratos.` });
  };

  const filters: TableFilterConfig[] = [
    { key: 'tipo', label: 'Tipo', options: TIPOS_SERVICO.map((t) => ({ label: t, value: t, count: servicos.filter((s) => s.tipo === t).length })) },
    { key: 'fase', label: 'Fase', options: FASES_SERVICO.map((f) => ({ label: f, value: f, count: servicos.filter((s) => s.fase === f).length })) },
  ];

  const columns: ColumnDef<ServicoRecord>[] = [
    {
      key: 'nome', header: 'Serviço',
      render: (r) => <span className="hierarchy-node"><Wrench size={14} className="text-accent" /><strong>{r.nome}</strong></span>,
    },
    {
      key: 'tipo', header: 'Tipo', width: '170px',
      render: (r) => (
        <span className={`status-pill ${r.tipo === 'Laboratório' ? 'status-pill-blue' : r.tipo === 'Classificação' ? 'status-pill-accent' : 'status-pill-neutral'}`}>
          {r.tipo}
        </span>
      ),
    },
    {
      key: 'fase', header: 'Fase', width: '110px',
      render: (r) => <span className="uf-badge">{r.fase}</span>,
    },
    {
      key: 'unidadeCobranca', header: 'Cobrança', width: '150px',
      render: (r) => <span className="text-xs text-secondary">{r.unidadeCobranca}</span>,
    },
    {
      key: 'exigeValor', header: 'Exige valor', width: '135px',
      render: (r) => (
        <div onClick={(e) => e.stopPropagation()} title="Define se o serviço é cobrado com valor">
          <button type="button" role="switch" aria-checked={r.exigeValor} aria-label={`Exige valor: ${r.nome}`}
            className={`toggle ${r.exigeValor ? 'toggle-checked' : ''}`} onClick={() => toggleServico(r.id)}>
            <span className="toggle-thumb" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="produtores-toolbar">
        <p className="produtores-note"><ShieldCheck size={14} className="text-accent" />
          {cobraveis} de {servicos.length} serviços são <strong className="text-accent">cobráveis</strong>.</p>
        <Button size="sm" onClick={() => setIsOpen(true)}><Plus size={15} /> Novo serviço</Button>
      </div>

      <DataTable<ServicoRecord>
        colecao="agrosphere.op.servicos"
        columns={columns}
        data={servicos}
        searchPlaceholder="Buscar serviço, tipo ou fase..."
        searchFields={['nome', 'tipo', 'fase', 'unidadeCobranca']}
        filters={filters}
        onRowClick={(row) => toggleServico(row.id)}
        bulkActions={(ids) => (
          <Button variant="danger" size="sm" onClick={() => setPendingDelete(ids)}><Trash2 size={14} /> Excluir {ids.length}</Button>
        )}
      />

      <Modal open={isOpen} onClose={() => setIsOpen(false)} title="Cadastrar serviço técnico"
        description="Defina tipo, fase da operação e como o serviço será cobrado."
        footer={<><Button variant="secondary" onClick={() => setIsOpen(false)}>Cancelar</Button><Button type="submit" form="servico-form">Salvar</Button></>}>
        <form id="servico-form" onSubmit={submit} className="generic-form">
          <div className="form-group"><label htmlFor="svname">Nome do serviço</label>
            <input id="svname" data-autofocus value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Umididade NIR" required /></div>
          <div className="form-row">
            <div className="form-group"><label htmlFor="svtipo">Tipo</label>
              <select id="svtipo" value={tipo} onChange={(e) => setTipo(e.target.value as ServicoRecord['tipo'])}>
                {TIPOS_SERVICO.map((t) => <option key={t} value={t}>{t}</option>)}
              </select></div>
            <div className="form-group"><label htmlFor="svfase">Fase da operação</label>
              <select id="svfase" value={fase} onChange={(e) => setFase(e.target.value as ServicoRecord['fase'])}>
                {FASES_SERVICO.map((f) => <option key={f} value={f}>{f}</option>)}
              </select></div>
          </div>
          <div className="form-group"><label htmlFor="svun">Unidade de cobrança</label>
            <select id="svun" value={unidade} onChange={(e) => setUnidade(e.target.value as (typeof UNIDADES_COBRANCA)[number])}>
              {UNIDADES_COBRANCA.map((u) => <option key={u} value={u}>{u}</option>)}
            </select></div>
          <label className="checkbox-field-wrap">
            <input type="checkbox" checked={exigeValor} onChange={(e) => setExigeValor(e.target.checked)} />
            <span>Exige lançamento de valor</span>
          </label>
        </form>
      </Modal>

      <ConfirmDialog open={pendingDelete.length > 0} onClose={() => setPendingDelete([])}
        title="Excluir serviços selecionados?"
        description={`${qtd(pendingDelete.length, 'serviço')} ${plural(pendingDelete.length, 'deixará', 'deixarão')} de aparecer nos contratos.`}
        confirmLabel="Excluir" destructive
        onConfirm={() => { removeServicos(pendingDelete); setPendingDelete([]); }} />
    </>
  );
}

/* ============================================================
 * TAGS DE PEDÁGIO
 * ============================================================ */

export function TagsPedagioPanel() {
  const { tagsPedagio, addTagPedagio, removeTags, toggleTagStatus } = useOperacao();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [numero, setNumero] = useState('');
  const [erro, setErro] = useState('');
  const [copiado, setCopiado] = useState<string | null>(null);

  const disponiveis = tagsPedagio.filter((t) => t.status === 'Disponível').length;
  const vinculadas = tagsPedagio.filter((t) => t.status === 'Vinculada').length;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const resultado = addTagPedagio(numero);
    if (!resultado.ok) {
      setErro(resultado.motivo ?? 'Não foi possível cadastrar.');
      return;
    }
    setErro(''); setNumero(''); setIsOpen(false);
    toast({ title: 'Tag cadastrada', description: `Tag ${numero.replace(/\D/g, '')} disponível para vinculação.` });
  };

  const copiarTags = () => {
    const texto = tagsPedagio.map((t) => t.numero).join('\n');
    navigator.clipboard?.writeText(texto);
    setCopiado('all');
    setTimeout(() => setCopiado(null), 1800);
    toast({ title: 'Tags copiadas', description: `${tagsPedagio.length} números copiados para a área de transferência.` });
  };

  const columns: ColumnDef<TagPedagioRecord>[] = [
    {
      key: 'numero', header: 'Número da tag',
      render: (r) => <span className="hierarchy-node"><Rss size={14} className="text-accent" /><strong className="font-mono">{r.numero}</strong></span>,
    },
    {
      key: 'status', header: 'Status', width: '140px',
      render: (r) => (
        <span className={`status-pill ${r.status === 'Vinculada' ? 'status-pill-accent' : r.status === 'Bloqueada' ? 'status-pill-amber' : 'status-pill-neutral'}`}>
          <span className="status-indicator-dot" />{r.status}
        </span>
      ),
    },
    {
      key: 'transportadora', header: 'Transportadora', width: '220px',
      render: (r) => r.transportadora
        ? <span className="text-xs text-secondary">{r.transportadora}</span>
        : <span className="text-muted text-xs">—</span>,
    },
    {
      key: 'veiculo', header: 'Veículo', width: '130px',
      render: (r) => r.veiculo ? <span className="font-mono text-xs">{r.veiculo}</span> : <span className="text-muted text-xs">—</span>,
    },
    {
      key: 'acoes', header: 'Ações', width: '120px', align: 'right', sortable: false,
      render: (r) => (
        <div className="treasury-row-actions" onClick={(e) => e.stopPropagation()}>
          <button type="button" className="table-action-btn" aria-label={`Copiar tag ${r.numero}`}
            onClick={() => {
              navigator.clipboard?.writeText(r.numero);
              setCopiado(r.id); setTimeout(() => setCopiado(null), 1800);
            }}>
            {copiado === r.id ? <Check size={14} className="text-accent" /> : <Copy size={14} />}
          </button>
          <button type="button" className="table-action-btn" aria-label={`Alternar bloqueio da tag ${r.numero}`}
            onClick={() => toggleTagStatus(r.id)}>
            {r.status === 'Bloqueada' ? <ShieldCheck size={14} /> : <ShieldAlert size={14} />}
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="tags-summary-grid">
        <div className="treasury-summary-card is-consolidated">
          <div className="treasury-summary-icon"><Rss size={18} /></div>
          <div className="treasury-summary-body">
            <span className="treasury-summary-label">Total de tags</span>
            <strong>{tagsPedagio.length}</strong>
            <small>11 dígitos · numeradas</small>
          </div>
        </div>
        <div className="treasury-summary-card">
          <div className="treasury-summary-icon ok"><ShieldCheck size={18} /></div>
          <div className="treasury-summary-body">
            <span className="treasury-summary-label">Disponíveis</span>
            <strong className="balance-positive">{disponiveis}</strong>
            <small>Prontas para vinculação</small>
          </div>
        </div>
        <div className="treasury-summary-card">
          <div className="treasury-summary-icon alert"><ShieldAlert size={18} /></div>
          <div className="treasury-summary-body">
            <span className="treasury-summary-label">Vinculadas</span>
            <strong>{vinculadas}</strong>
            <small>Em veículos na operação</small>
          </div>
        </div>
        <div className="tags-actions">
          <Button variant="secondary" size="sm" onClick={copiarTags} disabled={!tagsPedagio.length}>
            {copiado === 'all' ? <Check size={15} /> : <Copy size={15} />} Copiar todas
          </Button>
          <Button size="sm" onClick={() => { setErro(''); setNumero(''); setIsOpen(true); }}><Plus size={15} /> Nova tag</Button>
        </div>
      </div>

      <DataTable<TagPedagioRecord>
        colecao="agrosphere.op.tags"
        columns={columns}
        data={tagsPedagio}
        searchPlaceholder="Buscar por número da tag, transportadora ou placa..."
        searchFields={['numero', 'transportadora', 'veiculo']}
        dateField="criadaEm"
        dateFieldLabel="Data de cadastro"
        defaultPageSize={10}
        bulkActions={(ids) => (
          <Button variant="danger" size="sm" onClick={() => { removeTags(ids); }}><Trash2 size={14} /> Excluir {ids.length}</Button>
        )}
      />

      <Modal open={isOpen} onClose={() => setIsOpen(false)} title="Cadastrar tag de pedágio"
        description="O número deve conter exatamente 11 dígitos numéricos."
        size="sm"
        footer={<><Button variant="secondary" onClick={() => setIsOpen(false)}>Cancelar</Button><Button type="submit" form="tag-form">Salvar tag</Button></>}>
        <form id="tag-form" onSubmit={submit} className="generic-form">
          <div className="form-group">
            <label htmlFor="tnum">Número da tag</label>
            <input id="tnum" data-autofocus inputMode="numeric" value={numero} maxLength={11}
              onChange={(e) => { setNumero(e.target.value.replace(/\D/g, '')); setErro(''); }}
              placeholder="Ex: 6900649999"
              aria-invalid={Boolean(erro)} aria-describedby={erro ? 'tnum-err' : 'tnum-hint'} required />
            {erro ? <span className="field-error" id="tnum-err" role="alert">{erro}</span>
              : <span className="field-hint" id="tnum-hint">
                {numero.length > 0 && !isTagValida(numero)
                  ? `Faltam ${qtd(11 - numero.length, 'dígito')}.`
                  : 'Formato 69006XXXXXX.'}
              </span>}
          </div>
        </form>
      </Modal>
    </>
  );
}
