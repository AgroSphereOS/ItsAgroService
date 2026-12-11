import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, KeyRound, LockKeyhole, Mail, ShieldCheck, TriangleAlert } from 'lucide-react';
import { useAuth } from '../../providers/auth-provider';
import { AUTH_MODE, DEMO_SENHA_PADRAO, ErroAuth, USUARIOS_DEMO, validarSenhaLocal } from '../../services/auth-api';
import { PERFIL_RESUMO, PERFIL_ROTULO, podeAcessarTela } from '../../config/access';
import { CLIENT_NAME, DEVELOPER_NAME, PLATFORM_VERSION, findPage } from '../../config/navigation';
import { ITSLogo } from '../../components/its-logo';
import { Button } from '../../components/ui/button';

function AuthLayout({ children }: { children: React.ReactNode }) {
  return <div className="auth-screen">
    <section className="auth-visual" aria-hidden="true">
      <img src="/images/agrosphere-fields.jpg" alt="" />
      <div className="auth-visual-shade" />
      <div className="auth-visual-copy">
        <ITSLogo />
        <p className="auth-visual-headline">Clareza para decidir.<br />Simplicidade para operar.</p>
        <p className="auth-visual-sub">Gest&atilde;o de inspe&ccedil;&otilde;es e opera&ccedil;&otilde;es agroindustriais.</p>
      </div>
    </section>
    <main className="auth-panel">
      <div className="auth-panel-inner">{children}</div>
      <footer className="auth-footer">{CLIENT_NAME} &middot; powered by {DEVELOPER_NAME} &middot; v{PLATFORM_VERSION}</footer>
    </main>
  </div>;
}

function CampoSenha({ id, rotulo, valor, aoMudar, autoComplete, autoFocus }: {
  id: string; rotulo: string; valor: string; aoMudar: (v: string) => void; autoComplete: string; autoFocus?: boolean;
}) {
  const [visivel, setVisivel] = useState(false);
  return <div className="auth-field">
    <label htmlFor={id}>{rotulo}</label>
    <div className="auth-input">
      <LockKeyhole size={17} aria-hidden="true" />
      <input id={id} type={visivel ? 'text' : 'password'} value={valor} onChange={(e) => aoMudar(e.target.value)}
        autoComplete={autoComplete} autoFocus={autoFocus} required maxLength={200} />
      <button type="button" className="auth-input-toggle" onClick={() => setVisivel((v) => !v)}
        aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={visivel}>
        {visivel ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  </div>;
}

export function LoginPage() {
  const { entrar, estado } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const aviso = estado.status === 'anonimo' ? estado.aviso : undefined;
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const autenticar = async (emailUsado: string, senhaUsada: string) => {
    setErro(null);
    setEnviando(true);
    try {
      const usuario = await entrar(emailUsado, senhaUsada);
      // Link direto é mantido só se o perfil puder abrir a tela; senão, começa no Início.
      const destino = findPage(pathname);
      if (destino && !podeAcessarTela(usuario.perfil, destino.id)) navigate('/', { replace: true });
    } catch (falha) {
      setErro(falha instanceof ErroAuth ? falha.message : 'Não foi possível entrar. Tente novamente.');
      setEnviando(false);
    }
  };

  const enviar = (evento: FormEvent) => {
    evento.preventDefault();
    if (!email.trim() || !senha) {
      setErro('Informe e-mail e senha.');
      return;
    }
    void autenticar(email, senha);
  };

  return <AuthLayout>
    <h1 className="auth-title">Entrar</h1>
    <p className="auth-lead">Use o e-mail e a senha que a ger&ecirc;ncia cadastrou para voc&ecirc;.</p>

    {aviso && !erro && <p className="auth-alert auth-alert-info" role="status"><TriangleAlert size={16} />{aviso}</p>}
    {erro && <p className="auth-alert" role="alert"><TriangleAlert size={16} />{erro}</p>}

    <form className="auth-form" onSubmit={enviar} noValidate>
      <div className="auth-field">
        <label htmlFor="login-email">E-mail</label>
        <div className="auth-input">
          <Mail size={17} aria-hidden="true" />
          <input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            autoComplete="username" inputMode="email" autoFocus required maxLength={200} />
        </div>
      </div>
      <CampoSenha id="login-senha" rotulo="Senha" valor={senha} aoMudar={setSenha} autoComplete="current-password" />
      <Button type="submit" className="auth-submit" loading={enviando}>Entrar<ArrowRight size={16} /></Button>
    </form>
    <p className="auth-help">Esqueceu a senha? Pe&ccedil;a &agrave; ger&ecirc;ncia para gerar uma senha provis&oacute;ria.</p>

    {AUTH_MODE === 'demo' && <section className="auth-demo" aria-labelledby="demo-title">
      <h2 id="demo-title">Modo demonstra&ccedil;&atilde;o</h2>
      <p>Entre com um perfil de exemplo. Senha de todos: <code>{DEMO_SENHA_PADRAO}</code>. Este modo n&atilde;o usa o banco e n&atilde;o deve ir para produ&ccedil;&atilde;o.</p>
      <div className="auth-demo-list">
        {USUARIOS_DEMO.map((u) => <button key={u.id} type="button" className="auth-demo-option" disabled={enviando}
          onClick={() => { setEmail(u.email); setSenha(DEMO_SENHA_PADRAO); void autenticar(u.email, DEMO_SENHA_PADRAO); }}>
          <span className={`perfil-chip perfil-${u.perfil}`}>{PERFIL_ROTULO[u.perfil]}</span>
          <strong>{u.nome}{u.empresa ? ` · ${u.empresa}` : ''}</strong>
          <small>{PERFIL_RESUMO[u.perfil]}</small>
        </button>)}
      </div>
    </section>}
  </AuthLayout>;
}

/** Formulário de troca de senha: tela cheia no primeiro acesso, ou dentro de um modal. */
export function TrocarSenhaForm({ aoConcluir, aoCancelar, primeiroAcesso = false }: {
  aoConcluir?: () => void; aoCancelar?: () => void; primeiroAcesso?: boolean;
}) {
  const { trocarSenha } = useAuth();
  const [atual, setAtual] = useState('');
  const [nova, setNova] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    const fraca = validarSenhaLocal(nova);
    if (fraca) { setErro(fraca); return; }
    if (nova !== confirmacao) { setErro('A confirmação não confere com a nova senha.'); return; }
    if (nova === atual) { setErro('Escolha uma senha diferente da atual.'); return; }
    setErro(null);
    setEnviando(true);
    try {
      await trocarSenha(atual, nova);
      aoConcluir?.();
    } catch (falha) {
      setErro(falha instanceof ErroAuth ? falha.message : 'Não foi possível trocar a senha.');
    } finally {
      setEnviando(false);
    }
  };

  return <form className="auth-form" onSubmit={enviar} noValidate>
    {erro && <p className="auth-alert" role="alert"><TriangleAlert size={16} />{erro}</p>}
    <CampoSenha id="senha-atual" rotulo={primeiroAcesso ? 'Senha provisória' : 'Senha atual'} valor={atual} aoMudar={setAtual}
      autoComplete="current-password" autoFocus />
    <CampoSenha id="senha-nova" rotulo="Nova senha" valor={nova} aoMudar={setNova} autoComplete="new-password" />
    <CampoSenha id="senha-confirmacao" rotulo="Repita a nova senha" valor={confirmacao} aoMudar={setConfirmacao} autoComplete="new-password" />
    <p className="auth-hint"><ShieldCheck size={15} />Pelo menos 8 caracteres, com letras e n&uacute;meros.</p>
    <div className="auth-actions">
      {aoCancelar && <Button variant="secondary" onClick={aoCancelar}>Cancelar</Button>}
      <Button type="submit" className="auth-submit" loading={enviando}><KeyRound size={16} />Salvar nova senha</Button>
    </div>
  </form>;
}

export function PrimeiroAcessoPage() {
  const { estado, sair } = useAuth();
  const nome = estado.status === 'autenticado' ? estado.usuario.nome.split(' ')[0] : '';
  return <AuthLayout>
    <h1 className="auth-title">Ol&aacute;, {nome}. Crie sua senha.</h1>
    <p className="auth-lead">Voc&ecirc; entrou com uma senha provis&oacute;ria. Defina uma senha s&oacute; sua para continuar.</p>
    <TrocarSenhaForm primeiroAcesso />
    <button type="button" className="auth-link" onClick={() => void sair()}>Sair e entrar com outra conta</button>
  </AuthLayout>;
}
