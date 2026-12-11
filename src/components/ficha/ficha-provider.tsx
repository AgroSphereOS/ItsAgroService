/**
 * Ficha do registro: painel lateral com o resumo completo de um cadastro e
 * edição rápida campo a campo (ou da ficha inteira), para quem tem permissão.
 *
 * Abre de qualquer lugar: `abrirFicha(chave, registro)`. A permissão vem do
 * perfil sobre a coleção (config/access.ts), então vale igual em todas as
 * telas onde o registro aparece. A gravação passa pela guarda de escrita,
 * auditoria e sincronização do usePersistentState.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, History, Lock, Pencil, Trash2, X } from 'lucide-react';
import { Button, IconButton } from '../ui/button';
import { ConfirmDialog } from '../ui/confirm-dialog';
import { FICHAS, UFS, exibirValor, lerEdicao, paraEdicao, type CampoFicha } from '../../config/fichas';
import { editarNaColecao, lerColecaoAtual, removerDaColecao } from '../../hooks/use-persistent-state';
import { podeAlterarChave, useAuth } from '../../providers/auth-provider';
import { useToast } from '../../providers/toast-provider';
import { aoMudarAuditoria, historicoDoRegistro, type EntradaAuditoria } from '../../services/audit-logger';
import { obterAuditoria } from '../../config/audit-map';
import type { AuditLogRecord } from '../../data/administracao-data';
import { onlyDigits } from '../../utils/document-validation';

type Registro = Record<string, unknown> & { id: string };

interface OpcoesFicha {
  /** Abre já com todos os campos em edição. */
  editar?: boolean;
}

interface FichaContexto {
  abrirFicha: (chave: string, registro: { id: string }, opcoes?: OpcoesFicha) => void;
  temFicha: (chave?: string) => boolean;
  podeAlterar: (chave?: string) => boolean;
}

const Contexto = createContext<FichaContexto>({
  abrirFicha: () => undefined,
  temFicha: () => false,
  podeAlterar: () => false,
});

export const useFicha = () => useContext(Contexto);

/* ------------------------------------------------------------------ */
/* Resumo: números ligados ao registro, lidos das outras coleções      */
/* ------------------------------------------------------------------ */

const lerColecao = (chave: string) => lerColecaoAtual(chave) as Registro[] | null;

const contar = (chave: string, filtro: (r: Registro) => boolean): number | null => {
  const lista = lerColecao(chave);
  return lista ? lista.filter(filtro).length : null;
};

const RESUMOS: Record<string, (r: Registro) => Array<[string, number | string | null]>> = {
  'agrosphere.cadastros.clientes': (r) => {
    const nomes = [r.razaoSocial, r.nomeFantasia].filter(Boolean).map(String);
    return [
      ['Unidades vinculadas', contar('agrosphere.cadastros.clientes', (c) => nomes.includes(String(c.holdingPai ?? '')))],
      ['Grupo', r.holdingPai ? String(r.holdingPai) : 'Matriz / independente'],
    ];
  },
  'agrosphere.cadastros.cargos': (r) => [
    ['Colaboradores no cargo', contar('agrosphere.cadastros.funcionarios', (f) => f.cargo === r.nome)],
    ['Ativos agora', contar('agrosphere.cadastros.funcionarios', (f) => f.cargo === r.nome && f.situacao === 'Ativo')],
  ],
  'agrosphere.op.coordenacoes': (r) => [
    ['Supervisões', contar('agrosphere.op.supervisoes', (s) => s.coordenacaoId === r.id)],
    ['Filiais vinculadas', contar('agrosphere.op.vinculos', (v) => v.coordenacaoNome === r.nome)],
  ],
  'agrosphere.op.supervisoes': (r) => [
    ['Filiais vinculadas', contar('agrosphere.op.vinculos', (v) => v.supervisaoId === r.id)],
    ['Locais de serviço', contar('agrosphere.op.locais', (l) => l.supervisaoNome === r.nome)],
  ],
  'agrosphere.op.transportadoras': (r) => [
    ['Tags de pedágio', contar('agrosphere.op.tags', (t) => t.transportadora === r.nome)],
  ],
  'agrosphere.op.tipos-local': (r) => [['Locais deste tipo', contar('agrosphere.op.locais', (l) => l.tipo === r.nome)]],
  'agrosphere.op.tipos-produto': (r) => [['Produtos deste tipo', contar('agrosphere.op.produtos', (p) => p.tipoId === r.id)]],
};

/* ------------------------------------------------------------------ */
/* Provedor                                                            */
/* ------------------------------------------------------------------ */

export function FichaProvider({ children }: { children: ReactNode }) {
  const { estado } = useAuth();
  const perfil = estado.status === 'autenticado' ? estado.usuario.perfil : null;
  const [aberta, setAberta] = useState<{ chave: string; registro: Registro; editar: boolean; n: number } | null>(null);

  const podeAlterar = useCallback((chave?: string) => Boolean(chave && perfil && podeAlterarChave(perfil, chave)), [perfil, estado]); // eslint-disable-line react-hooks/exhaustive-deps
  const temFicha = useCallback((chave?: string) => Boolean(chave && FICHAS[chave]), []);
  const abrirFicha = useCallback((chave: string, registro: { id: string }, opcoes?: OpcoesFicha) => {
    if (!FICHAS[chave]) return;
    setAberta((anterior) => ({ chave, registro: { ...registro } as Registro, editar: Boolean(opcoes?.editar), n: (anterior?.n ?? 0) + 1 }));
  }, []);

  const valor = useMemo(() => ({ abrirFicha, temFicha, podeAlterar }), [abrirFicha, temFicha, podeAlterar]);

  return (
    <Contexto.Provider value={valor}>
      {children}
      {createPortal(
        <AnimatePresence>
          {aberta && (
            <FichaPainel key={`${aberta.chave}:${aberta.registro.id}:${aberta.n}`} chave={aberta.chave} inicial={aberta.registro}
              editarTudo={aberta.editar} podeEditar={podeAlterar(aberta.chave)} aoFechar={() => setAberta(null)} />
          )}
        </AnimatePresence>,
        document.body,
      )}
    </Contexto.Provider>
  );
}

/* ------------------------------------------------------------------ */
/* Painel                                                              */
/* ------------------------------------------------------------------ */

interface PainelProps {
  chave: string;
  inicial: Registro;
  editarTudo: boolean;
  podeEditar: boolean;
  aoFechar: () => void;
}

type Rascunho = Record<string, string | boolean>;

function FichaPainel({ chave, inicial, editarTudo, podeEditar, aoFechar }: PainelProps) {
  const def = FICHAS[chave];
  const { toast } = useToast();
  const [registro, setRegistro] = useState<Registro>(inicial);
  const [modoFicha, setModoFicha] = useState(editarTudo && podeEditar);
  const [campoAtivo, setCampoAtivo] = useState<string | null>(null);
  const [rascunho, setRascunho] = useState<Rascunho>({});
  const [erros, setErros] = useState<Record<string, string>>({});
  const [copiado, setCopiado] = useState<string | null>(null);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const painelRef = useRef<HTMLElement>(null);
  const [aba, setAba] = useState<'dados' | 'historico'>('dados');
  const [historico, setHistorico] = useState<AuditLogRecord[]>(() => historicoDoRegistro(chave, inicial.id));
  useEffect(() => aoMudarAuditoria(() => setHistorico(historicoDoRegistro(chave, inicial.id))), [chave, inicial.id]);

  const campos = useMemo(() => def.secoes.flatMap((s) => s.campos), [def]);
  const editaveis = useMemo(() => campos.filter((c) => c.editavel !== false), [campos]);

  const iniciarFicha = useCallback(() => {
    setRascunho(Object.fromEntries(editaveis.map((c) => [c.chave, paraEdicao(c, registro[c.chave])])));
    setErros({});
    setCampoAtivo(null);
    setModoFicha(true);
  }, [editaveis, registro]);

  // Abriu pelo lápis da tabela: já entra com a ficha em edição.
  useEffect(() => { if (editarTudo && podeEditar) iniciarFicha(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const cancelarEdicao = useCallback(() => {
    setCampoAtivo(null);
    setModoFicha(false);
    setErros({});
  }, []);

  useEffect(() => {
    const aoTeclar = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || confirmarExclusao) return;
      if (campoAtivo || modoFicha) cancelarEdicao(); else aoFechar();
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [campoAtivo, modoFicha, confirmarExclusao, cancelarEdicao, aoFechar]);

  useEffect(() => { painelRef.current?.focus(); }, []);

  const duplicado = (campo: CampoFicha, valor: unknown): string | null => {
    if (!['cnpj', 'cpf', 'documento'].includes(campo.tipo ?? '')) return null;
    const lista = lerColecao(chave) ?? [];
    const digitos = onlyDigits(String(valor));
    const outro = lista.find((r) => r.id !== registro.id && onlyDigits(String(r[campo.chave] ?? '')) === digitos);
    return outro ? `${campo.rotulo} já cadastrado em outro registro.` : null;
  };

  const moduloAuditoria = obterAuditoria(chave)?.modulo ?? 'Cadastros';
  const entradaEdicao = (alteracao: Record<string, unknown>): EntradaAuditoria => {
    const alteracoes = Object.entries(alteracao).map(([k, novo]) => {
      const campo = campos.find((c) => c.chave === k) ?? { chave: k, rotulo: k };
      return { campo: campo.rotulo, de: exibirValor(campo, registro[k]), para: exibirValor(campo, novo) };
    });
    return {
      acao: `Ficha do ${def.nome} alterada`, modulo: moduloAuditoria, tipo: 'edicao',
      descricao: `${def.titulo({ ...registro, ...alteracao })}: ${alteracoes.map((a) => a.campo.toLowerCase()).join(', ')}.`,
      registro: { chave, id: registro.id }, alteracoes,
    };
  };

  const gravar = (alteracao: Record<string, unknown>, mensagem: string) => {
    if (!Object.keys(alteracao).length) { cancelarEdicao(); return; }
    if (!editarNaColecao(chave, registro.id, alteracao, entradaEdicao(alteracao))) {
      toast({ title: 'Não foi possível salvar', description: 'Seu perfil não pode alterar este cadastro.', kind: 'error' });
      return;
    }
    setRegistro((atual) => ({ ...atual, ...alteracao }));
    cancelarEdicao();
    toast({ title: mensagem, description: def.titulo({ ...registro, ...alteracao }) });
  };

  const validar = (campo: CampoFicha, entrada: string | boolean, base: Record<string, unknown>) => {
    const lido = lerEdicao(campo, entrada, base);
    if ('erro' in lido) return lido;
    const repetido = duplicado(campo, lido.valor);
    return repetido ? { erro: repetido } : lido;
  };

  const salvarCampo = (campo: CampoFicha) => {
    const lido = validar(campo, rascunho[campo.chave] ?? '', registro);
    if ('erro' in lido) { setErros({ [campo.chave]: lido.erro }); return; }
    if (lido.valor === registro[campo.chave]) { cancelarEdicao(); return; }
    gravar({ [campo.chave]: lido.valor }, `${campo.rotulo} atualizado`);
  };

  const salvarFicha = () => {
    const alteracao: Record<string, unknown> = {};
    const novosErros: Record<string, string> = {};
    const base = { ...registro, ...rascunho };
    for (const campo of editaveis) {
      const entrada = rascunho[campo.chave];
      if (entrada === undefined || entrada === paraEdicao(campo, registro[campo.chave])) continue;
      const lido = validar(campo, entrada, base);
      if ('erro' in lido) novosErros[campo.chave] = lido.erro;
      else if (lido.valor !== registro[campo.chave]) alteracao[campo.chave] = lido.valor;
    }
    if (Object.keys(novosErros).length) { setErros(novosErros); return; }
    gravar(alteracao, `Ficha do ${def.nome} atualizada`);
  };

  const editarCampo = (campo: CampoFicha) => {
    setModoFicha(false);
    setErros({});
    setRascunho({ [campo.chave]: paraEdicao(campo, registro[campo.chave]) });
    setCampoAtivo(campo.chave);
  };

  const excluir = () => {
    if (removerDaColecao(chave, [registro.id], {
      acao: `Registro excluído`, modulo: moduloAuditoria, tipo: 'exclusao',
      descricao: `${def.nome[0].toUpperCase()}${def.nome.slice(1)}: ${def.titulo(registro)}.`, registro: { chave, id: registro.id },
    })) {
      toast({ title: `${def.nome[0].toUpperCase()}${def.nome.slice(1)} excluído`, description: def.titulo(registro) });
      aoFechar();
    } else {
      toast({ title: 'Não foi possível excluir', description: 'Seu perfil não pode alterar este cadastro.', kind: 'error' });
    }
  };

  const copiar = (k: string, texto: string) => {
    navigator.clipboard?.writeText(texto);
    setCopiado(k);
    setTimeout(() => setCopiado(null), 1800);
  };

  const resumo = (RESUMOS[chave]?.(registro) ?? []).filter(([, v]) => v !== null);
  const selo = def.selo ? registro[def.selo] : undefined;
  const textoSelo = typeof selo === 'boolean' ? (selo ? 'Ativo' : 'Inativo') : selo ? String(selo) : '';
  const seloNegativo = /inativ|suspens|deslig|bloque|análise|false/i.test(textoSelo) || selo === false;
  const editando = modoFicha || campoAtivo !== null;

  return (
    <div className="detail-drawer-overlay ficha-overlay">
      <motion.div className="detail-drawer-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={aoFechar} />
      <motion.aside ref={painelRef} tabIndex={-1} className="detail-drawer-panel ficha-painel" role="dialog" aria-modal="true"
        aria-label={`Ficha: ${def.titulo(registro)}`} data-ficha={chave}
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}>
        <div className="detail-drawer-header">
          <div className="detail-header-text">
            <div className="detail-header-top">
              <span className="eyebrow">Ficha do {def.nome}</span>
              {textoSelo && <span className={`status-pill ${seloNegativo ? 'status-pill-neutral' : 'status-pill-accent'}`}>{textoSelo}</span>}
            </div>
            <h2>{def.titulo(registro) || '—'}</h2>
            {def.subtitulo && <p className="detail-subtitle">{def.subtitulo(registro)}</p>}
          </div>
          <IconButton icon={X} label="Fechar ficha" onClick={aoFechar} />
        </div>

        <div className="ficha-abas" role="tablist" aria-label="Seções da ficha">
          <button type="button" role="tab" aria-selected={aba === 'dados'} className={aba === 'dados' ? 'is-ativa' : ''} onClick={() => setAba('dados')}>Dados</button>
          <button type="button" role="tab" aria-selected={aba === 'historico'} className={aba === 'historico' ? 'is-ativa' : ''} onClick={() => { cancelarEdicao(); setAba('historico'); }}>
            Histórico{historico.length > 0 && <span className="tab-count">{historico.length}</span>}
          </button>
        </div>

        {aba === 'historico' ? (
          <div className="detail-drawer-body" role="tabpanel" aria-label="Histórico">
            {historico.length === 0 ? (
              <p className="ficha-historico-vazio"><History size={15} /> Nenhuma alteração registrada neste registro.</p>
            ) : (
              <ol className="ficha-historico">
                {historico.map((h) => (
                  <li key={h.id}>
                    <div className="ficha-historico-topo">
                      <strong>{h.usuario}</strong>
                      <time dateTime={h.dataHora}>{new Date(h.dataHora).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</time>
                    </div>
                    {h.alteracoes?.length ? (
                      <ul>
                        {h.alteracoes.map((a, i) => (
                          <li key={i}><span className="ficha-historico-campo">{a.campo}</span> <del>{a.de}</del> <span aria-hidden="true">→</span> <ins>{a.para}</ins></li>
                        ))}
                      </ul>
                    ) : <p>{h.acao}</p>}
                  </li>
                ))}
              </ol>
            )}
          </div>
        ) : (
        <div className="detail-drawer-body" role="tabpanel" aria-label="Dados">
          {podeEditar ? (
            !editando && <p className="ficha-dica"><Pencil size={13} /> Clique no lápis ao lado de um campo para editar só ele.</p>
          ) : (
            <p className="ficha-dica ficha-dica-bloqueio" data-testid="ficha-somente-leitura"><Lock size={13} /> Somente consulta: seu perfil não altera este cadastro.</p>
          )}

          {resumo.length > 0 && (
            <div className="detail-section">
              <h3 className="detail-section-title">Resumo</h3>
              <div className="ficha-resumo">
                {resumo.map(([rotulo, valor]) => (
                  <div key={rotulo} className="ficha-resumo-item"><strong>{typeof valor === 'number' ? valor.toLocaleString('pt-BR') : valor}</strong><span>{rotulo}</span></div>
                ))}
              </div>
            </div>
          )}

          {def.secoes.map((secao) => (
            <div key={secao.titulo} className="detail-section">
              <h3 className="detail-section-title">{secao.titulo}</h3>
              <div className="detail-grid">
                {secao.campos.map((campo) => {
                  const ativo = campoAtivo === campo.chave || (modoFicha && campo.editavel !== false);
                  const valorBruto = registro[campo.chave];
                  const texto = exibirValor(campo, valorBruto);
                  return (
                    <div key={campo.chave} className={`detail-field ficha-campo${ativo ? ' ficha-campo-ativo' : ''}`} data-campo={campo.chave}>
                      <span className="detail-field-label">{campo.rotulo}</span>
                      {ativo ? (
                        <EditorCampo campo={campo} valor={rascunho[campo.chave] ?? paraEdicao(campo, valorBruto)} erro={erros[campo.chave]}
                          autoFocus={campoAtivo === campo.chave}
                          aoMudar={(v) => setRascunho((r) => ({ ...r, [campo.chave]: v }))}
                          aoSalvar={modoFicha ? salvarFicha : () => salvarCampo(campo)}
                          rapido={!modoFicha} aoCancelar={cancelarEdicao} />
                      ) : (
                        <div className="detail-field-value-wrap">
                          <span className="detail-field-value">{texto}</span>
                          {campo.copiavel && texto !== '—' && (
                            <button type="button" className="detail-copy-btn" onClick={() => copiar(campo.chave, String(valorBruto))} aria-label={`Copiar ${campo.rotulo}`}>
                              {copiado === campo.chave ? <Check size={13} className="text-accent" /> : <Copy size={13} />}
                            </button>
                          )}
                          {podeEditar && campo.editavel !== false && !modoFicha && (
                            <button type="button" className="ficha-lapis" onClick={() => editarCampo(campo)} aria-label={`Editar ${campo.rotulo}`} title={`Editar ${campo.rotulo}`}>
                              <Pencil size={13} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        )}

        <div className="detail-drawer-footer">
          {podeEditar && def.excluivel && !editando && aba === 'dados' && (
            <Button variant="ghost" size="sm" className="ficha-excluir" onClick={() => setConfirmarExclusao(true)}>
              <Trash2 size={14} /> Excluir
            </Button>
          )}
          <div className="detail-footer-actions">
            {modoFicha ? (
              <>
                <Button variant="secondary" size="sm" onClick={cancelarEdicao}>Cancelar</Button>
                <Button size="sm" onClick={salvarFicha}><Check size={14} /> Salvar alterações</Button>
              </>
            ) : podeEditar && aba === 'dados' ? (
              <>
                <Button variant="secondary" size="sm" onClick={aoFechar}>Fechar</Button>
                <Button size="sm" onClick={iniciarFicha} disabled={campoAtivo !== null}><Pencil size={14} /> Editar ficha</Button>
              </>
            ) : (
              <Button variant="secondary" size="sm" onClick={aoFechar}>Fechar</Button>
            )}
          </div>
        </div>
      </motion.aside>
      <ConfirmDialog open={confirmarExclusao} onClose={() => setConfirmarExclusao(false)} onConfirm={excluir} destructive
        title={`Excluir ${def.nome}?`} confirmLabel="Excluir"
        description={`"${def.titulo(registro)}" sai da base para todos os usuários. A exclusão fica registrada na auditoria.`} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Campo em edição                                                     */
/* ------------------------------------------------------------------ */

interface EditorProps {
  campo: CampoFicha;
  valor: string | boolean;
  erro?: string;
  autoFocus: boolean;
  rapido: boolean;
  aoMudar: (valor: string | boolean) => void;
  aoSalvar: () => void;
  aoCancelar: () => void;
}

function EditorCampo({ campo, valor, erro, autoFocus, rapido, aoMudar, aoSalvar, aoCancelar }: EditorProps) {
  const id = `ficha-${campo.chave}`;
  const aoTeclar = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && campo.tipo !== 'textarea') { event.preventDefault(); aoSalvar(); }
  };
  const comum = { id, autoFocus, 'aria-label': campo.rotulo, 'aria-invalid': Boolean(erro) || undefined, onKeyDown: aoTeclar, className: 'form-input ficha-input' };
  const opcoes = campo.tipo === 'uf' ? UFS : campo.opcoes;

  let controle: ReactNode;
  if (campo.tipo === 'booleano') {
    controle = (
      <label className="ficha-sn">
        <input id={id} type="checkbox" autoFocus={autoFocus} checked={Boolean(valor)} onChange={(e) => aoMudar(e.target.checked)} onKeyDown={aoTeclar} />
        <span>{valor ? 'Sim' : 'Não'}</span>
      </label>
    );
  } else if (opcoes) {
    const atual = String(valor);
    controle = (
      <select {...comum} value={atual} onChange={(e) => aoMudar(e.target.value)}>
        {!opcoes.includes(atual) && <option value={atual}>{atual || 'Selecione'}</option>}
        {opcoes.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    );
  } else if (campo.tipo === 'textarea') {
    controle = <textarea {...comum} rows={3} value={String(valor)} onChange={(e) => aoMudar(e.target.value)} />;
  } else {
    const tipoInput = campo.tipo === 'email' ? 'email' : campo.tipo === 'data' ? 'date' : campo.tipo === 'telefone' ? 'tel' : 'text';
    const modo = campo.tipo === 'numero' || campo.tipo === 'moeda' ? 'decimal' : campo.tipo === 'telefone' ? 'tel' : undefined;
    controle = <input {...comum} type={tipoInput} inputMode={modo} value={String(valor)} onChange={(e) => aoMudar(e.target.value)} />;
  }

  return (
    <div className="ficha-editor">
      <div className="ficha-editor-linha">
        {controle}
        {rapido && (
          <span className="ficha-editor-acoes">
            <button type="button" className="ficha-ok" onClick={aoSalvar} aria-label={`Salvar ${campo.rotulo}`} title="Salvar (Enter)"><Check size={14} /></button>
            <button type="button" className="ficha-cancelar" onClick={aoCancelar} aria-label="Cancelar edição" title="Cancelar (Esc)"><X size={14} /></button>
          </span>
        )}
      </div>
      {erro ? <span className="ficha-erro" role="alert">{erro}</span> : campo.ajuda && <span className="ficha-ajuda">{campo.ajuda}</span>}
    </div>
  );
}
