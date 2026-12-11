import { useState, type FormEvent } from 'react';
import { CheckCircle2, CircleSlash, CreditCard, Plus, ShieldCheck, Trash2, User } from 'lucide-react';
import { PanelRightOpen } from 'lucide-react';
import { useFicha } from '../../components/ficha/ficha-provider';
import { Button } from '../../components/ui/button';
import { EmptyState } from '../../components/ui/states';
import { Modal } from '../../components/ui/modal';
import { ConfirmDialog } from '../../components/ui/confirm-dialog';
import { useAdministracao } from '../../providers/administracao-provider';
import { useToast } from '../../providers/toast-provider';
import { formatBRL, type CartaoDespesaRecord } from '../../data/administracao-data';
import { cn } from '../../utils/cn';
import { plural, qtd } from '../../utils/plural';

export function CartoesPanel() {
  const { abrirFicha } = useFicha();
  const { cartoes, addCartao, toggleCartao, removeCartoes } = useAdministracao();
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [pendingDelete, setPendingDelete] = useState<string[]>([]);

  const [nome, setNome] = useState('');
  const [final, setFinal] = useState('');
  const [titular, setTitular] = useState('');
  const [bandeira, setBandeira] = useState<CartaoDespesaRecord['bandeira']>('Visa');
  const [limite, setLimite] = useState('');

  const limiteTotal = cartoes.filter((c) => c.ativo).reduce((a, c) => a + c.limiteMensal, 0);

  const toggleSelect = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || !titular.trim()) return;
    const limiteNum = Number(limite.replace(/[^\d,.-]/g, '').replace(',', '.')) || 0;
    addCartao({ nome: nome.trim(), finalQuatro: final.trim() || '0000', titular: titular.trim(), bandeira, limiteMensal: limiteNum, diaFechamento: 25, diaVencimento: 5, ativo: true });
    setIsAddOpen(false); setNome(''); setFinal(''); setTitular(''); setLimite('');
    toast({ title: 'Cartão cadastrado', description: 'O cartão já pode receber lançamentos de despesa.' });
  };

  if (!cartoes.length) {
    return (
      <div className="cards-empty-wrap">
        <EmptyState
          icon={CreditCard}
          title="Nenhum cartão corporativo cadastrado"
          description="Cadastre um cartão para controlar titular, limite mensal e vencimento."
          action={<Button onClick={() => setIsAddOpen(true)}><Plus size={16} /> Cadastrar primeiro cartão</Button>}
        />
        <div className="cards-tips">
          <div><ShieldCheck size={16} className="text-accent" /><span>Limite mensal por cartão, com alçada na aprovação.</span></div>
          <div><CheckCircle2 size={16} className="text-accent" /><span>Cartões ativos entram automaticamente no consolidado de limites.</span></div>
        </div>
        <CartaoModal open={isAddOpen} onClose={() => setIsAddOpen(false)} onSubmit={handleAdd}
          nome={nome} setNome={setNome} final={final} setFinal={setFinal}
          titular={titular} setTitular={setTitular} bandeira={bandeira} setBandeira={setBandeira} limite={limite} setLimite={setLimite} />
      </div>
    );
  }

  return (
    <div className="cards-shell">
      <div className="cards-toolbar">
        <div>
          <h2 className="cards-title">Cartões de despesa</h2>
          <p className="cards-subtitle">Limite ativo consolidado: <strong className="text-accent">{formatBRL(limiteTotal)}</strong></p>
        </div>
        <div className="cards-toolbar-actions">
          {selected.length > 0 && (
            <Button variant="danger" size="sm" onClick={() => setPendingDelete(selected)}>
              <Trash2 size={14} /> Remover {selected.length}
            </Button>
          )}
          <Button size="sm" onClick={() => setIsAddOpen(true)}><Plus size={15} /> Novo cartão</Button>
        </div>
      </div>

      <div className="cards-grid" role="list">
        {cartoes.map((card) => (
          <label key={card.id} role="listitem" className={cn('corp-card', !card.ativo && 'corp-card-inactive', selected.includes(card.id) && 'corp-card-selected')}>
            <input className="corp-card-check" type="checkbox" checked={selected.includes(card.id)} onChange={() => toggleSelect(card.id)} aria-label={`Selecionar cartão ${card.nome}`} />
            <div className="corp-card-head">
              <CreditCard size={20} className="corp-card-brand-icon" />
              <span className="corp-card-flag">{card.bandeira}</span>
              <button type="button" className="corp-card-ficha" aria-label={`Abrir ficha do cartão ${card.nome}`} title="Abrir ficha"
                onClick={(e) => { e.preventDefault(); abrirFicha('agrosphere.admin.cartoes', card); }}>
                <PanelRightOpen size={14} />
              </button>
            </div>
            <div className="corp-card-number font-mono">•••• {card.finalQuatro}</div>
            <div className="corp-card-row">
              <div><small>Titular</small><strong>{card.titular}</strong></div>
              <div><small>Identificação</small><strong>{card.nome}</strong></div>
            </div>
            <div className="corp-card-row corp-card-row-bottom">
              <div><small>Limite mensal</small><strong>{formatBRL(card.limiteMensal)}</strong></div>
              <div><small>Fecha {card.diaFechamento} · Vence {card.diaVencimento}</small>
                <button type="button" className={cn('corp-card-status', card.ativo ? 'is-on' : 'is-off')} onClick={(e) => { e.preventDefault(); toggleCartao(card.id); }}>
                  {card.ativo ? <><CheckCircle2 size={11} /> Ativo</> : <><CircleSlash size={11} /> Inativo</>}
                </button>
              </div>
            </div>
          </label>
        ))}
      </div>

      <CartaoModal open={isAddOpen} onClose={() => setIsAddOpen(false)} onSubmit={handleAdd}
        nome={nome} setNome={setNome} final={final} setFinal={setFinal}
        titular={titular} setTitular={setTitular} bandeira={bandeira} setBandeira={setBandeira} limite={limite} setLimite={setLimite} />

      <ConfirmDialog
        open={pendingDelete.length > 0}
        onClose={() => setPendingDelete([])}
        title="Remover cartões selecionados?"
        description={`${qtd(pendingDelete.length, 'cartão')} ${plural(pendingDelete.length, 'será removido', 'serão removidos')} do cadastro.`}
        confirmLabel="Remover cartões"
        destructive
        onConfirm={() => { removeCartoes(pendingDelete); setSelected([]); setPendingDelete([]); }}
      />
    </div>
  );
}

interface CartaoModalProps {
  open: boolean; onClose: () => void; onSubmit: (e: FormEvent) => void;
  nome: string; setNome: (v: string) => void;
  final: string; setFinal: (v: string) => void;
  titular: string; setTitular: (v: string) => void;
  bandeira: CartaoDespesaRecord['bandeira']; setBandeira: (v: CartaoDespesaRecord['bandeira']) => void;
  limite: string; setLimite: (v: string) => void;
}

function CartaoModal({ open, onClose, onSubmit, nome, setNome, final, setFinal, titular, setTitular, bandeira, setBandeira, limite, setLimite }: CartaoModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Cadastrar cartão de despesa"
      description="Identifique o cartão, o titular e o limite mensal."
      footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" form="novo-cartao-form">Salvar cartão</Button></>}>
      <form id="novo-cartao-form" onSubmit={onSubmit} className="generic-form">
        <div className="form-group"><label htmlFor="cnome">Identificação do cartão</label>
          <input id="cnome" data-autofocus placeholder="Ex: OPERAÇÃO MT-1 / FECHO SAFRA" value={nome} onChange={(e) => setNome(e.target.value)} required /></div>
        <div className="form-row">
          <div className="form-group"><label htmlFor="cfinal">Final do cartão</label>
            <input id="cfinal" placeholder="4 últimos dígitos" maxLength={4} value={final} onChange={(e) => setFinal(e.target.value.replace(/\D/g, ''))} /></div>
          <div className="form-group"><label htmlFor="cbandeira">Bandeira</label>
            <select id="cbandeira" value={bandeira} onChange={(e) => setBandeira(e.target.value as CartaoDespesaRecord['bandeira'])}>
              <option value="Visa">Visa</option><option value="Mastercard">Mastercard</option><option value="Elo">Elo</option>
            </select></div>
        </div>
        <div className="form-group"><label htmlFor="ctitular">Titular / Responsável</label>
          <div className="input-with-icon"><User size={16} />
            <input id="ctitular" placeholder="Ex: BRENDA MARIANO ESPINDOLA" value={titular} onChange={(e) => setTitular(e.target.value)} required /></div></div>
        <div className="form-group"><label htmlFor="climite">Limite mensal (R$)</label>
          <input id="climite" type="number" inputMode="decimal" min="0" step="500" placeholder="8000" value={limite} onChange={(e) => setLimite(e.target.value)} /></div>
      </form>
    </Modal>
  );
}
