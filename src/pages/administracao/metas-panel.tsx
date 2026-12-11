import { useMemo, useState, type FormEvent } from 'react';
import { CalendarRange, ChevronLeft, ChevronRight, Pencil, Plus, Target, Trash2, Wand2 } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Modal } from '../../components/ui/modal';
import { ConfirmDialog } from '../../components/ui/confirm-dialog';
import { useAdministracao } from '../../providers/administracao-provider';
import { useToast } from '../../providers/toast-provider';
import { formatToneladas, MESES_ABREVIADOS, MESES_COMPLETOS } from '../../data/administracao-data';
import { cn } from '../../utils/cn';
import { qtd } from '../../utils/plural';

const DIAS_POR_MES: Record<number, number> = { 1: 31, 2: 28, 3: 31, 4: 30, 5: 31, 6: 30, 7: 31, 8: 31, 9: 30, 10: 31, 11: 30, 12: 31 };

export function MetasPanel() {
  const { metas, saveMeta, removeMeta, fillMetasComMedia, clearMetas } = useAdministracao();
  const { toast } = useToast();
  const now = new Date();
  const [ano, setAno] = useState(now.getFullYear());
  const [editingMes, setEditingMes] = useState<number | null>(null);
  const [valor, setValor] = useState('');
  const [confirmFill, setConfirmFill] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const doAno = useMemo(() => metas.filter((m) => m.ano === ano), [metas, ano]);
  const totalAno = doAno.reduce((a, m) => a + m.toneladas, 0);

  const isPassadoOuAtual = (mes: number) => ano < now.getFullYear() || (ano === now.getFullYear() && mes <= now.getMonth() + 1);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const num = Number(valor.replace(',', '.'));
    if (editingMes === null || !(num > 0)) return;
    saveMeta(ano, editingMes, num);
    setEditingMes(null); setValor('');
    toast({ title: 'Meta registrada', description: `Meta de ${MESES_COMPLETOS[editingMes - 1]} atualizada.` });
  };

  return (
    <div className="goals-panel">
      <div className="goals-toolbar">
        <div className="goals-year-nav">
          <button type="button" className="pagination-btn" onClick={() => setAno((a) => a - 1)} aria-label="Ano anterior"><ChevronLeft size={15} /></button>
          <strong className="goals-year">{ano}</strong>
          <button type="button" className="pagination-btn" onClick={() => setAno((a) => a + 1)} aria-label="Próximo ano"><ChevronRight size={15} /></button>
        </div>
        <div className="goals-summary">
          <span><Target size={13} className="text-accent" /> Total do ano: <strong>{formatToneladas(totalAno)}</strong></span>
          <span><CalendarRange size={13} className="text-muted" /> {doAno.length} de 12 meses com meta</span>
        </div>
        <div className="goals-actions">
          <Button variant="secondary" size="sm" disabled={!doAno.length} onClick={() => setConfirmFill(true)}><Wand2 size={14} /> Aplicar média ao ano</Button>
          <Button variant="ghost" size="sm" disabled={!doAno.length} onClick={() => setConfirmClear(true)}><Trash2 size={14} /> Zerar {ano}</Button>
        </div>
      </div>

      <div className="goals-grid" role="list" aria-label={`Metas mensais de ${ano}`}>
        {MESES_ABREVIADOS.map((abrev, idx) => {
          const mes = idx + 1;
          const meta = doAno.find((m) => m.mes === mes);
          const futuro = !isPassadoOuAtual(mes);
          const mediaDia = meta ? meta.toneladas / DIAS_POR_MES[mes] : 0;
          return (
            <div key={abrev} role="listitem"
              className={cn('goal-card', meta ? 'goal-card-defined' : 'goal-card-empty', futuro && 'goal-card-future')}>
              <header className="goal-card-header">
                <span className="goal-month-name">{abrev}</span>
                {meta ? (
                  <span className="goal-day-avg">{formatToneladas(Number(mediaDia.toFixed(0)))}/dia</span>
                ) : <span className="goal-period-tag">{futuro ? 'Planejar' : 'Sem meta'}</span>}
              </header>
              {meta ? (
                <>
                  <div className="goal-value">{formatToneladas(meta.toneladas)}</div>
                  <div className="goal-track" aria-hidden="true"><span className="goal-track-fill" style={{ width: `${Math.min(100, (meta.toneladas / Math.max(totalAno / 12, meta.toneladas)) * 100)}%` }} /></div>
                  <div className="goal-card-actions">
                    <button type="button" className="table-action-btn" aria-label={`Editar meta de ${MESES_COMPLETOS[idx]}`}
                      onClick={() => { setEditingMes(mes); setValor(String(meta.toneladas).replace('.', ',')); }}>
                      <Pencil size={13} />
                    </button>
                    <button type="button" className="table-action-btn" aria-label={`Remover meta de ${MESES_COMPLETOS[idx]}`}
                      onClick={() => { removeMeta(ano, mes); toast({ title: 'Meta removida', description: MESES_COMPLETOS[idx] }); }}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </>
              ) : (
                <button type="button" className="goal-create-btn"
                  aria-label={`Criar meta para ${MESES_COMPLETOS[idx]} de ${ano}`}
                  onClick={() => { setEditingMes(mes); setValor(''); }}>
                  <Plus size={14} /> Criar meta
                </button>
              )}
            </div>
          );
        })}
      </div>

      <Modal open={editingMes !== null} onClose={() => setEditingMes(null)}
        title={editingMes !== null ? `Meta de ${MESES_COMPLETOS[editingMes - 1]} / ${ano}` : ''}
        description="Defina o volume de inspeções planejado para o mês, em toneladas (t)."
        footer={<><Button variant="secondary" onClick={() => setEditingMes(null)}>Cancelar</Button><Button type="submit" form="meta-form">Salvar meta</Button></>}>
        <form id="meta-form" onSubmit={handleSave} className="generic-form">
          <div className="form-group"><label htmlFor="mvalor">Volume mensal (t)</label>
            <input id="mvalor" data-autofocus inputMode="decimal" placeholder="Ex: 38500" value={valor}
              onChange={(e) => setValor(e.target.value)} required />
            <span className="field-hint">Use ponto ou vírgula para decimais. A tela calcula automaticamente a média diária.</span>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={confirmFill} onClose={() => setConfirmFill(false)}
        title="Aplicar média ao ano todo?"
        description="Os meses sem meta receberão automaticamente a média dos meses já definidos. As metas existentes não serão alteradas."
        confirmLabel="Aplicar média"
        onConfirm={() => {
          const criadas = fillMetasComMedia(ano);
          toast({ title: 'Metas preenchidas', description: criadas ? `${qtd(criadas, 'mês completado', 'meses completados')} com a média do ano.` : 'Nenhuma meta definida para calcular a média.' });
        }} />

      <ConfirmDialog open={confirmClear} onClose={() => setConfirmClear(false)}
        title={`Zerar todas as metas de ${ano}?`}
        description="Os meses voltarão ao estado inicial. Esta ação afeta apenas o ano exibido."
        confirmLabel="Zerar metas"
        destructive
        onConfirm={() => clearMetas(ano)} />
    </div>
  );
}
