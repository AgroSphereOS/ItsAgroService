/**
 * Visões de tabela.
 *
 * - O estado da tabela (busca, filtros, ordenação e período) fica no link,
 *   com prefixo por tabela (`clientes.q=adm&clientes.f=nivel:Nacional`).
 *   Copiar o endereço compartilha exatamente o que está na tela.
 * - Visões salvas: o usuário dá nome a um estado e volta a ele com um clique.
 *   Ficam neste navegador, separadas por usuário.
 */
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bookmark, Check, Link2, Trash2, X } from 'lucide-react';
import { useAuth } from '../../../providers/auth-provider';
import { useToast } from '../../../providers/toast-provider';

export interface EstadoTabela {
  q: string;
  f: Record<string, string>;
  o: string | null;
  d: 'asc' | 'desc';
  p: string;
  de: string;
  ate: string;
}

export const ESTADO_VAZIO: EstadoTabela = { q: '', f: {}, o: null, d: 'asc', p: 'all', de: '', ate: '' };

interface VisaoSalva { nome: string; estado: EstadoTabela }

const SEP_FILTRO = '|';

function lerDoLink(params: URLSearchParams, id: string): Partial<EstadoTabela> | null {
  const g = (k: string) => params.get(`${id}.${k}`);
  const chaves = ['q', 'f', 'o', 'p', 'de', 'ate'];
  if (!chaves.some((k) => g(k) !== null)) return null;
  const f: Record<string, string> = {};
  for (const par of (g('f') ?? '').split(SEP_FILTRO)) {
    const i = par.indexOf(':');
    if (i > 0) f[par.slice(0, i)] = par.slice(i + 1);
  }
  const [o, d] = (g('o') ?? '').split(':');
  return { q: g('q') ?? '', f, o: o || null, d: d === 'desc' ? 'desc' : 'asc', p: g('p') ?? 'all', de: g('de') ?? '', ate: g('ate') ?? '' };
}

function escreverNoLink(params: URLSearchParams, id: string, e: EstadoTabela): URLSearchParams {
  const novo = new URLSearchParams(params);
  const set = (k: string, v: string | null) => { if (v) novo.set(`${id}.${k}`, v); else novo.delete(`${id}.${k}`); };
  set('q', e.q.trim() || null);
  const filtros = Object.entries(e.f).filter(([, v]) => v && v !== 'ALL');
  set('f', filtros.length ? filtros.map(([k, v]) => `${k}:${v}`).join(SEP_FILTRO) : null);
  set('o', e.o ? `${e.o}:${e.d}` : null);
  set('p', e.p !== 'all' ? e.p : null);
  set('de', e.p === 'custom' ? e.de || null : null);
  set('ate', e.p === 'custom' ? e.ate || null : null);
  return novo;
}

const igual = (a: EstadoTabela, b: EstadoTabela) => JSON.stringify(a) === JSON.stringify(b);

/** Liga o estado da tabela ao link. `aplicar` recebe o estado vindo do link. */
export function useEstadoNoLink(id: string | undefined, estado: EstadoTabela, aplicar: (e: EstadoTabela) => void) {
  const [params, setParams] = useSearchParams();
  const pronto = useRef(false);

  // Ao abrir: o que está no link vale.
  useEffect(() => {
    if (!id) return;
    const doLink = lerDoLink(params, id);
    if (doLink) aplicar({ ...ESTADO_VAZIO, ...doLink });
    pronto.current = true;
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  // A cada mudança: o link acompanha, sem criar entrada nova no histórico.
  useEffect(() => {
    if (!id || !pronto.current) return;
    const atual = lerDoLink(params, id);
    if (atual && igual({ ...ESTADO_VAZIO, ...atual }, estado)) return;
    if (!atual && igual(ESTADO_VAZIO, estado)) return;
    setParams((p) => escreverNoLink(p, id, estado), { replace: true });
  }, [id, estado]); // eslint-disable-line react-hooks/exhaustive-deps
}

function chaveVisoes(usuarioId: string) {
  return `agrosphere.visoes.${usuarioId}`;
}

function lerVisoes(usuarioId: string, id: string): VisaoSalva[] {
  try {
    const todas = JSON.parse(localStorage.getItem(chaveVisoes(usuarioId)) ?? '{}');
    return Array.isArray(todas?.[id]) ? todas[id] : [];
  } catch {
    return [];
  }
}

function gravarVisoes(usuarioId: string, id: string, lista: VisaoSalva[]) {
  try {
    const todas = JSON.parse(localStorage.getItem(chaveVisoes(usuarioId)) ?? '{}') ?? {};
    todas[id] = lista;
    localStorage.setItem(chaveVisoes(usuarioId), JSON.stringify(todas));
  } catch { /* sem armazenamento: visões só nesta sessão */ }
}

/** Botão "Visões": salvar o estado atual, aplicar, excluir e copiar o link. */
export function MenuVisoes({ id, estado, aplicar }: { id: string; estado: EstadoTabela; aplicar: (e: EstadoTabela) => void }) {
  const { estado: auth } = useAuth();
  const usuarioId = auth.status === 'autenticado' ? auth.usuario.id : 'anonimo';
  const { toast } = useToast();
  const [aberto, setAberto] = useState(false);
  const [visoes, setVisoes] = useState<VisaoSalva[]>(() => lerVisoes(usuarioId, id));
  const [nome, setNome] = useState('');
  const caixa = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => { if (caixa.current && !caixa.current.contains(e.target as Node)) setAberto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setAberto(false); } };
    document.addEventListener('mousedown', fora);
    window.addEventListener('keydown', esc, true);
    return () => { document.removeEventListener('mousedown', fora); window.removeEventListener('keydown', esc, true); };
  }, [aberto]);

  const ativa = visoes.find((v) => igual(v.estado, estado));
  const vazio = igual(estado, ESTADO_VAZIO);

  const salvar = () => {
    const n = nome.trim().slice(0, 40);
    if (!n) return;
    const lista = [...visoes.filter((v) => v.nome !== n), { nome: n, estado }];
    setVisoes(lista); gravarVisoes(usuarioId, id, lista); setNome('');
    toast({ title: 'Visão salva', description: n });
  };
  const excluir = (n: string) => {
    const lista = visoes.filter((v) => v.nome !== n);
    setVisoes(lista); gravarVisoes(usuarioId, id, lista);
  };
  const copiarLink = () => {
    navigator.clipboard?.writeText(window.location.href);
    toast({ title: 'Link copiado', description: 'Quem abrir verá a tabela com os mesmos filtros.' });
  };

  return (
    <div className="visoes" ref={caixa}>
      <button type="button" className={`table-filter-toggle-btn${ativa ? ' filter-active' : ''}`} aria-haspopup="dialog" aria-expanded={aberto}
        onClick={() => setAberto((a) => !a)}>
        <Bookmark size={15} />
        <span>{ativa ? ativa.nome : 'Visões'}</span>
      </button>
      {aberto && (
        <div className="visoes-menu" role="dialog" aria-label="Visões salvas">
          <button type="button" className={`visoes-item${vazio ? ' is-ativa' : ''}`} onClick={() => { aplicar(ESTADO_VAZIO); setAberto(false); }}>
            {vazio ? <Check size={14} /> : <span className="visoes-espaco" />}Padrão (sem filtros)
          </button>
          {visoes.map((v) => (
            <div key={v.nome} className={`visoes-linha${ativa?.nome === v.nome ? ' is-ativa' : ''}`}>
              <button type="button" className="visoes-item" onClick={() => { aplicar(v.estado); setAberto(false); }}>
                {ativa?.nome === v.nome ? <Check size={14} /> : <span className="visoes-espaco" />}{v.nome}
              </button>
              <button type="button" className="visoes-excluir" aria-label={`Excluir visão ${v.nome}`} onClick={() => excluir(v.nome)}><Trash2 size={13} /></button>
            </div>
          ))}
          <form className="visoes-salvar" onSubmit={(e) => { e.preventDefault(); salvar(); }}>
            <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder={vazio ? 'Filtre a tabela para salvar' : 'Nome da visão'}
              aria-label="Nome da visão" disabled={vazio} maxLength={40} />
            <button type="submit" disabled={vazio || !nome.trim()}>Salvar</button>
          </form>
          <div className="visoes-rodape">
            <button type="button" onClick={copiarLink}><Link2 size={13} /> Copiar link desta visão</button>
            <button type="button" aria-label="Fechar" onClick={() => setAberto(false)}><X size={13} /></button>
          </div>
        </div>
      )}
    </div>
  );
}
