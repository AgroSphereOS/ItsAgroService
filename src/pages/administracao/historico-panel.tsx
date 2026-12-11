import { useMemo, useState } from 'react';
import { Clock, Download, History, Pencil, PlusCircle, Search, Settings2, ShieldCheck, Trash2, User } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { EmptyState } from '../../components/ui/states';
import { ConfirmDialog } from '../../components/ui/confirm-dialog';
import { useAuditLog } from '../../providers/audit-log-provider';
import { normalizeSearch } from '../../utils/search';
import { cn } from '../../utils/cn';

const TIPO_META = {
  criacao: { label: 'Criação', icon: PlusCircle, cls: 'audit-ok' },
  edicao: { label: 'Edição', icon: Pencil, cls: 'audit-info' },
  exclusao: { label: 'Exclusão', icon: Trash2, cls: 'audit-warn' },
  configuracao: { label: 'Configuração', icon: Settings2, cls: 'audit-info' },
  sessao: { label: 'Sessão', icon: ShieldCheck, cls: 'audit-neutral' },
  exportacao: { label: 'Exportação', icon: Download, cls: 'audit-info' },
};

function formatDateTime(iso: string) {
  const d = new Date(iso);
  return {
    data: new Intl.DateTimeFormat('pt-BR').format(d),
    hora: new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(d),
  };
}

export function HistoricoPanel() {
  const { logs, clearLogs } = useAuditLog();
  const [query, setQuery] = useState('');
  const [tipo, setTipo] = useState<string>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => logs.filter((log) => {
    const q = normalizeSearch(query);
    const hit = !q || normalizeSearch(`${log.acao} ${log.descricao} ${log.modulo} ${log.usuario}`).includes(q);
    return hit && (tipo === 'all' || log.tipo === tipo);
  }), [logs, query, tipo]);

  return (
    <div className="audit-panel">
      <div className="audit-toolbar">
        <div className="audit-search">
          <Search size={15} className="text-muted" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar na trilha de auditoria..." aria-label="Buscar no histórico" />
        </div>
        <div className="audit-filters" role="tablist" aria-label="Filtrar por tipo de ação">
          {[{ value: 'all', label: 'Todas' }, ...Object.entries(TIPO_META).map(([v, m]) => ({ value: v, label: m.label }))].map((opt) => (
            <button key={opt.value} type="button" role="tab" aria-selected={tipo === opt.value}
              className={cn('filter-chip', tipo === opt.value && 'filter-chip-selected')}
              onClick={() => setTipo(opt.value)}>
              {opt.label}
            </button>
          ))}
        </div>
        <Button variant="ghost" size="sm" disabled={!logs.length} onClick={() => setConfirmClear(true)}>
          <Trash2 size={14} /> Limpar histórico
        </Button>
      </div>

      {filtered.length ? (
        <ol className="audit-timeline">
          {filtered.map((log) => {
            const meta = TIPO_META[log.tipo];
            const { data, hora } = formatDateTime(log.dataHora);
            const Icon = meta.icon;
            return (
              <li key={log.id} className="audit-item">
                <span className={cn('audit-icon', meta.cls)}><Icon size={14} /></span>
                <div className="audit-content">
                  <div className="audit-item-head">
                    <strong>{log.acao}</strong>
                    <span className="audit-module-badge">{log.modulo}</span>
                  </div>
                  <p>{log.descricao}</p>
                  <div className="audit-meta-row">
                    <span><User size={11} /> {log.usuario}</span>
                    <span><Clock size={11} /> {data} às {hora}</span>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <EmptyState icon={History} title="Nenhum registro na trilha"
          description="As ações realizadas no sistema aparecem aqui automaticamente, com data, hora e responsável."
          action={query ? <Button variant="secondary" onClick={() => setQuery('')}>Limpar busca</Button> : undefined} />
      )}

      <ConfirmDialog open={confirmClear} onClose={() => setConfirmClear(false)}
        title="Limpar a trilha de auditoria?"
        description="O histórico local será reiniciado. Um novo registro marcará a limpeza."
        confirmLabel="Limpar histórico"
        destructive
        onConfirm={clearLogs} />
    </div>
  );
}
