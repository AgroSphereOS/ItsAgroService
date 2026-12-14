import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  ArrowLeft, Check, CheckCheck, Info, Mic, MoreVertical, Pause, Phone, Play, Send, ShieldCheck, ShieldX, Sparkles, X,
} from 'lucide-react';
import { PageHeading } from '../components/ui/page-heading';
import { ITSLogoMark } from '../components/its-logo';
import { useUsuario } from '../providers/auth-provider';
import { useAdministracao } from '../providers/administracao-provider';
import { useOperacao } from '../providers/operacao-provider';
import { usePersistentState } from '../hooks/use-persistent-state';
import { useLiveMetrics } from '../hooks/use-live-metrics';
import {
  type ClienteRecord,
} from '../data/cadastros-data';
import { isClients } from '../data/cadastros-validation';
import { PERFIL_ROTULO } from '../config/access';
import { allRoutes } from '../config/navigation';
import {
  TELEFONES_DEMO, duracaoFala, exemplosDoPerfil, responder, type ContextoAssistente, type RespostaAssistente,
} from '../services/assistente';
import { cn } from '../utils/cn';
import { usePainel } from '../dados/dados';
import { colecaoInicial } from '../dados/dados';

/* ------------------------------------------------------------------ */

interface Mensagem {
  id: string;
  de: 'pessoa' | 'assistente';
  tipo: 'texto' | 'audio';
  texto: string;
  /** Roteiro de fala (áudio do assistente) ou transcrição (áudio da pessoa). */
  fala?: string;
  segundos: number;
  hora: string;
  transcrevendo?: boolean;
  lida?: boolean;
}

type ModoAudio = 'espelho' | 'sempre' | 'nunca';
type EtapaStatus = 'feito' | 'ativo' | 'bloqueado';

interface Etapa {
  titulo: string;
  detalhe: ReactNode;
  real?: string;
  status: EtapaStatus;
}

const hora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const esperar = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
let sequencia = 0;
const novoId = () => `m${Date.now().toString(36)}${(sequencia += 1)}`;

/** *negrito* do WhatsApp, sem HTML. */
function TextoWhats({ texto }: { texto: string }) {
  return <>{texto.split('\n').map((linha, i) => <span key={i} className="wa-line">
    {linha.split(/(\*[^*\n]+\*)/g).map((parte, j) => (parte.startsWith('*') && parte.endsWith('*') && parte.length > 2
      ? <strong key={j}>{parte.slice(1, -1)}</strong> : <span key={j}>{parte}</span>))}
    {'\n'}
  </span>)}</>;
}

/** Barras do áudio: sempre as mesmas para o mesmo texto. */
function ondas(semente: string, total = 34): number[] {
  let h = 7;
  for (const ch of semente) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return Array.from({ length: total }, (_, i) => {
    h = (h * 1103515245 + 12345) >>> 0;
    const base = 0.25 + ((h >>> 8) % 1000) / 1000 * 0.75;
    return i < 2 || i > total - 3 ? base * 0.45 : base;
  });
}

/* --------------------------- voz do navegador --------------------------- */

function vozPtBr(): SpeechSynthesisVoice | null {
  if (typeof speechSynthesis === 'undefined') return null;
  const vozes = speechSynthesis.getVoices();
  return vozes.find((v) => v.lang === 'pt-BR' && /google|luciana|francisca|natural/i.test(v.name))
    ?? vozes.find((v) => v.lang === 'pt-BR') ?? vozes.find((v) => v.lang.startsWith('pt')) ?? null;
}

function BolhaAudio({ mensagem, tocando, progresso, aoTocar }: {
  mensagem: Mensagem; tocando: boolean; progresso: number; aoTocar: () => void;
}) {
  const barras = useMemo(() => ondas(mensagem.fala ?? mensagem.texto), [mensagem.fala, mensagem.texto]);
  const daPessoa = mensagem.de === 'pessoa';
  return <div className="wa-audio" data-fala={mensagem.fala ?? mensagem.texto} data-segundos={mensagem.segundos} data-de={mensagem.de}>
    {!daPessoa && <span className="wa-audio-avatar" aria-hidden="true"><ITSLogoMark /></span>}
    <button type="button" className="wa-audio-play" onClick={aoTocar}
      aria-label={tocando ? 'Pausar áudio' : `Ouvir áudio de ${mmss(mensagem.segundos)}`}>
      {tocando ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
    </button>
    <div className="wa-audio-body">
      <div className="wa-wave" aria-hidden="true">
        {barras.map((v, i) => <span key={i} style={{ height: `${Math.round(v * 100)}%` }}
          className={i / barras.length <= progresso ? 'wa-wave-on' : undefined} />)}
      </div>
      <span className="wa-audio-time">{mmss(tocando ? mensagem.segundos * progresso : mensagem.segundos)}</span>
    </div>
    {daPessoa && <span className="wa-audio-avatar wa-audio-me" aria-hidden="true"><Mic size={15} /></span>}
  </div>;
}

/* ------------------------------------------------------------------ */

export default function AssistentePage() {
  const { LOCAIS_MAPA } = usePainel();
  const usuario = useUsuario();
  const { contasBancarias, cartoes, metas } = useAdministracao();
  const { produtores, transportadoras, locaisServico } = useOperacao();
  const [clientes] = usePersistentState<ClienteRecord[]>('agrosphere.cadastros.clientes', () => colecaoInicial<ClienteRecord>('clients'), isClients);
  const live = useLiveMetrics();

  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [status, setStatus] = useState<'online' | 'digitando…' | 'gravando áudio…'>('online');
  const [rascunho, setRascunho] = useState('');
  const [modoAudio, setModoAudio] = useState<ModoAudio>('espelho');
  const [etapas, setEtapas] = useState<Etapa[]>([]);
  const [ocupado, setOcupado] = useState(false);
  const [painelAudio, setPainelAudio] = useState(false);
  const [tocandoId, setTocandoId] = useState<string | null>(null);
  const [progresso, setProgresso] = useState(0);
  const conversa = useRef<HTMLDivElement>(null);
  const animacao = useRef<number | null>(null);
  const telefone = TELEFONES_DEMO[usuario.id] ?? 'telefone cadastrado';
  const exemplos = exemplosDoPerfil(usuario.perfil);

  const contexto: ContextoAssistente = useMemo(() => ({
    nome: usuario.nome, perfil: usuario.perfil, empresa: usuario.empresa,
    contas: contasBancarias, cartoes, metas, produtores, transportadoras, locais: locaisServico,
    clientes, ordens: LOCAIS_MAPA,
    producao: { realizado: live.producaoRealizada, meta: live.metaProducao, percentual: live.percentualMeta },
  }), [usuario, contasBancarias, cartoes, metas, produtores, transportadoras, locaisServico, clientes, live]);

  useEffect(() => {
    conversa.current?.scrollTo({ top: conversa.current.scrollHeight, behavior: 'smooth' });
  }, [mensagens, status]);

  const pararAudio = useCallback(() => {
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
    if (animacao.current) cancelAnimationFrame(animacao.current);
    animacao.current = null;
    setTocandoId(null);
    setProgresso(0);
  }, []);

  useEffect(() => pararAudio, [pararAudio]);

  const tocar = useCallback((mensagem: Mensagem) => {
    if (tocandoId === mensagem.id) { pararAudio(); return; }
    pararAudio();
    setTocandoId(mensagem.id);
    const inicio = performance.now();
    const total = mensagem.segundos * 1000;
    let terminouFala = typeof speechSynthesis === 'undefined';
    const passo = (agora: number) => {
      const p = Math.min((agora - inicio) / total, terminouFala ? 1 : 0.98);
      setProgresso(p);
      if (p >= 1) { pararAudio(); return; }
      animacao.current = requestAnimationFrame(passo);
    };
    animacao.current = requestAnimationFrame(passo);
    // A voz só toca para o áudio do assistente; o da pessoa é um exemplo transcrito.
    if (mensagem.de === 'assistente' && typeof speechSynthesis !== 'undefined') {
      try {
        const fala = new SpeechSynthesisUtterance(mensagem.fala ?? mensagem.texto);
        fala.lang = 'pt-BR';
        fala.rate = 0.98;
        const voz = vozPtBr();
        if (voz) fala.voice = voz;
        fala.onend = () => { terminouFala = true; setProgresso(1); setTimeout(pararAudio, 150); };
        fala.onerror = () => { terminouFala = true; };
        speechSynthesis.speak(fala);
      } catch {
        terminouFala = true;
      }
    } else {
      terminouFala = true;
    }
  }, [pararAudio, tocandoId]);

  const enviar = useCallback(async (pergunta: string, comoAudio: boolean) => {
    const texto = pergunta.trim();
    if (!texto || ocupado) return;
    setOcupado(true);
    setPainelAudio(false);
    setRascunho('');
    const idPessoa = novoId();
    const segundosPessoa = Math.max(2, Math.round(texto.length / 11));
    setMensagens((lista) => [...lista, {
      id: idPessoa, de: 'pessoa', tipo: comoAudio ? 'audio' : 'texto', texto, fala: texto, segundos: segundosPessoa,
      hora: hora(), transcrevendo: comoAudio,
    }]);

    const passos: Etapa[] = [{
      titulo: 'Mensagem recebida',
      detalhe: <>{comoAudio ? `Áudio de ${mmss(segundosPessoa)}` : 'Mensagem de texto'} de <strong>{telefone}</strong></>,
      real: 'A Meta envia a mensagem para o endereço /api/whatsapp do sistema, com assinatura conferida.',
      status: 'ativo',
    }];
    setEtapas([...passos]);
    await esperar(700);

    passos[0].status = 'feito';
    passos.push({
      titulo: 'Quem está falando',
      detalhe: <>{usuario.nome} · <span className={`perfil-chip perfil-${usuario.perfil}`}>{PERFIL_ROTULO[usuario.perfil]}{usuario.empresa ? ` · ${usuario.empresa}` : ''}</span></>,
      real: 'O número é procurado no cadastro de usuários. Número desconhecido não recebe dados.',
      status: 'feito',
    });
    setEtapas([...passos]);
    setMensagens((lista) => lista.map((m) => (m.id === idPessoa ? { ...m, lida: true } : m)));
    await esperar(600);

    if (comoAudio) {
      passos.push({ titulo: 'Transcrevendo o áudio', detalhe: 'Convertendo a fala em texto…', real: 'Um serviço de voz (ex.: Whisper) transcreve o arquivo .ogg do WhatsApp em 1 a 3 segundos.', status: 'ativo' });
      setEtapas([...passos]);
      await esperar(1300);
      passos[passos.length - 1] = { ...passos[passos.length - 1], titulo: 'Áudio transcrito', detalhe: <>&ldquo;{texto}&rdquo;</>, status: 'feito' };
      setEtapas([...passos]);
      setMensagens((lista) => lista.map((m) => (m.id === idPessoa ? { ...m, transcrevendo: false } : m)));
      await esperar(500);
    }

    const resposta: RespostaAssistente = responder(texto, contexto);
    const telaNome = resposta.tela ? allRoutes.find((page) => page.id === resposta.tela)?.label ?? resposta.tela : null;
    passos.push({
      titulo: 'Consulta escolhida',
      detalhe: <code className="assist-code">{resposta.consulta}</code>,
      real: 'Uma IA escolhe uma das consultas prontas. Ela nunca escreve SQL nem acessa o banco direto.',
      status: 'feito',
    });
    setEtapas([...passos]);
    await esperar(700);

    passos.push({
      titulo: resposta.permitido ? 'Permissão conferida' : 'Permissão negada',
      detalhe: resposta.tela
        ? (resposta.permitido
          ? <>{PERFIL_ROTULO[usuario.perfil]} pode ver <strong>{telaNome}</strong>{usuario.perfil === 'cliente' && resposta.tela === 'shipments' ? <> (só as O.S. da {usuario.empresa})</> : null}</>
          : <>{PERFIL_ROTULO[usuario.perfil]} não acessa <strong>{telaNome}</strong>. Nenhum dado é enviado.</>)
        : 'Sem dado restrito nesta resposta.',
      real: 'A mesma regra do site (config/access.ts) é aplicada de novo no servidor.',
      status: resposta.permitido ? 'feito' : 'bloqueado',
    });
    setEtapas([...passos]);

    const responderEmAudio = modoAudio === 'sempre' || (modoAudio === 'espelho' && comoAudio);
    setStatus(responderEmAudio ? 'gravando áudio…' : 'digitando…');
    await esperar(responderEmAudio ? 1800 : 1200);

    const segundosResposta = duracaoFala(resposta.fala);
    const novas: Mensagem[] = [];
    if (responderEmAudio) novas.push({ id: novoId(), de: 'assistente', tipo: 'audio', texto: resposta.texto, fala: resposta.fala, segundos: segundosResposta, hora: hora() });
    novas.push({ id: novoId(), de: 'assistente', tipo: 'texto', texto: resposta.texto, segundos: 0, hora: hora() });
    setMensagens((lista) => [...lista, ...novas]);
    setStatus('online');
    passos.push({
      titulo: 'Resposta enviada',
      detalhe: responderEmAudio ? `Texto + áudio de ${mmss(segundosResposta)}` : 'Mensagem de texto',
      real: responderEmAudio ? 'O áudio é gerado por um serviço de voz (texto para fala) e enviado como mensagem de voz.' : undefined,
      status: 'feito',
    });
    setEtapas([...passos]);
    setOcupado(false);
  }, [contexto, modoAudio, ocupado, telefone, usuario]);

  const aoEnviarTexto = (evento: FormEvent) => {
    evento.preventDefault();
    void enviar(rascunho, false);
  };

  return <>
    <PageHeading />
    <p className="assist-notice"><Info size={16} />
      <span><strong>Simulação.</strong> No sistema real, esta conversa acontece no WhatsApp de cada pessoa, pelo número dela.
        Aqui as respostas usam os mesmos dados e as mesmas permissões do seu perfil ({PERFIL_ROTULO[usuario.perfil]}).</span>
    </p>

    <div className="assist-layout">
      <section className="wa-phone" aria-label="Conversa com o assistente">
        <header className="wa-header">
          <ArrowLeft size={20} aria-hidden="true" />
          <span className="wa-avatar"><ITSLogoMark /></span>
          <span className="wa-title"><strong>IT&rsquo;S AgroService</strong><small aria-live="polite">{status}</small></span>
          <Phone size={19} aria-hidden="true" /><MoreVertical size={19} aria-hidden="true" />
        </header>

        <div className="wa-chat" ref={conversa}>
          <p className="wa-day">Hoje</p>
          <p className="wa-system"><ShieldCheck size={13} />Assistente oficial da IT&rsquo;S. Responde só o que o seu perfil pode ver.</p>
          {!mensagens.length && <div className="wa-empty">
            <p>Mande uma mensagem ou toque no microfone para enviar um áudio de exemplo.</p>
          </div>}
          {mensagens.map((m) => <div key={m.id} className={cn('wa-msg', m.de === 'pessoa' ? 'wa-out' : 'wa-in', m.tipo === 'audio' && 'wa-msg-audio')}>
            {m.tipo === 'audio'
              ? <>
                <BolhaAudio mensagem={m} tocando={tocandoId === m.id} progresso={tocandoId === m.id ? progresso : 0} aoTocar={() => tocar(m)} />
                {m.de === 'pessoa' && <p className="wa-transcript">{m.transcrevendo ? 'Transcrevendo…' : <>Transcrição: &ldquo;{m.texto}&rdquo;</>}</p>}
              </>
              : <p className="wa-text"><TextoWhats texto={m.texto} /></p>}
            <span className="wa-meta">{m.hora}{m.de === 'pessoa' && (m.lida ? <CheckCheck size={15} className="wa-read" /> : <Check size={15} />)}</span>
          </div>)}
          {status !== 'online' && <div className="wa-msg wa-in wa-typing" aria-hidden="true">
            {status === 'gravando áudio…' ? <><Mic size={15} /><span>gravando áudio</span></> : null}
            <i /><i /><i />
          </div>}
        </div>

        {painelAudio && <div className="wa-sheet" role="dialog" aria-label="Escolha um áudio de exemplo">
          <div className="wa-sheet-head">
            <strong>Enviar áudio</strong>
            <button type="button" onClick={() => setPainelAudio(false)} aria-label="Fechar"><X size={18} /></button>
          </div>
          <p>Nesta simulação, o microfone envia um destes áudios de exemplo, como se a pessoa tivesse falado:</p>
          {exemplos.map((e) => <button key={e} type="button" className="wa-sheet-option" disabled={ocupado} onClick={() => void enviar(e, true)}>
            <Mic size={16} />&ldquo;{e}&rdquo;
          </button>)}
        </div>}

        <form className="wa-composer" onSubmit={aoEnviarTexto}>
          <input value={rascunho} onChange={(e) => setRascunho(e.target.value)} placeholder="Mensagem" aria-label="Escrever mensagem" maxLength={300} disabled={ocupado} />
          {rascunho.trim()
            ? <button type="submit" className="wa-round" aria-label="Enviar mensagem" disabled={ocupado}><Send size={19} /></button>
            : <button type="button" className="wa-round" aria-label="Enviar áudio" disabled={ocupado} onClick={() => setPainelAudio((v) => !v)}><Mic size={20} /></button>}
        </form>
      </section>

      <aside className="assist-side">
        <section className="assist-card">
          <h2>O que acontece nos bastidores</h2>
          {etapas.length ? <ol className="assist-steps">
            {etapas.map((e, i) => <li key={`${e.titulo}-${i}`} className={`assist-step assist-step-${e.status}`}>
              <span className="assist-step-icon" aria-hidden="true">
                {e.status === 'bloqueado' ? <ShieldX size={15} /> : e.status === 'ativo' ? <span className="assist-spin" /> : <Check size={15} />}
              </span>
              <div>
                <strong>{e.titulo}</strong>
                <div className="assist-step-detail">{e.detalhe}</div>
                {e.real && <small>No sistema real: {e.real}</small>}
              </div>
            </li>)}
          </ol> : <p className="assist-empty">Envie uma pergunta para ver, passo a passo, como o sistema processa a mensagem.</p>}
        </section>

        <section className="assist-card">
          <h2>Experimente perguntar</h2>
          <div className="assist-chips">
            {exemplos.map((e) => <button key={e} type="button" className="assist-chip" disabled={ocupado} onClick={() => void enviar(e, true)}>
              <Mic size={14} />{e}
            </button>)}
            <button type="button" className="assist-chip" disabled={ocupado} onClick={() => void enviar(usuario.perfil === 'gerencia' ? 'Oi' : 'Qual o saldo das contas?', false)}>
              <Sparkles size={14} />{usuario.perfil === 'gerencia' ? 'Oi' : 'Qual o saldo das contas?'}
            </button>
          </div>
          <fieldset className="assist-mode">
            <legend>Responder em áudio</legend>
            {([['espelho', 'Quando a pessoa manda áudio'], ['sempre', 'Sempre'], ['nunca', 'Nunca']] as const).map(([valor, rotulo]) => <label key={valor}>
              <input type="radio" name="modo-audio" value={valor} checked={modoAudio === valor} onChange={() => setModoAudio(valor)} />{rotulo}
            </label>)}
          </fieldset>
        </section>
      </aside>
    </div>
  </>;
}

