import { POLITICA_PADRAO, TODAS_TELAS, isPerfil, normalizarPolitica, type Perfil, type PoliticaAcesso } from '../config/access';

/**
 * Cliente da autenticação.
 *
 * - `servidor` (padrão): login real em /api/auth/*, sessão em cookie HttpOnly.
 * - `demo` (VITE_AUTH_MODE=demo): usuários de exemplo guardados neste
 *   navegador, para apresentar o sistema sem banco. NUNCA use em produção:
 *   qualquer pessoa entra com qualquer perfil.
 */

export const AUTH_MODE: 'servidor' | 'demo' = import.meta.env.VITE_AUTH_MODE === 'demo' ? 'demo' : 'servidor';
const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

export interface UsuarioSessao {
  id: string;
  email: string;
  nome: string;
  perfil: Perfil;
  empresa: string | null;
  trocarSenha: boolean;
}

export interface UsuarioGerenciado extends UsuarioSessao {
  ativo: boolean;
  criadoEm: string;
  ultimoAcesso: string | null;
}

export interface NovoUsuario {
  nome: string;
  email: string;
  perfil: Perfil;
  empresa?: string;
}

export interface AlteracaoUsuario {
  id: string;
  nome?: string;
  perfil?: Perfil;
  empresa?: string;
  ativo?: boolean;
  resetarSenha?: boolean;
}

export interface ResultadoComSenha {
  user: UsuarioGerenciado;
  senhaProvisoria?: string;
}

/** Erro com mensagem pronta para a tela. `status` 0 = servidor inacessível. */
export class ErroAuth extends Error {
  constructor(message: string, readonly status: number, readonly codigo?: string) {
    super(message);
  }
}

function validarUsuario(valor: unknown): UsuarioSessao | null {
  if (!valor || typeof valor !== 'object') return null;
  const v = valor as Record<string, unknown>;
  if (typeof v.id !== 'string' || typeof v.email !== 'string' || typeof v.nome !== 'string' || !isPerfil(v.perfil)) return null;
  return {
    id: v.id, email: v.email, nome: v.nome, perfil: v.perfil,
    empresa: typeof v.empresa === 'string' ? v.empresa : null,
    trocarSenha: v.trocarSenha === true,
  };
}

/* ============================ servidor ============================ */

async function requisitar(caminho: string, init: RequestInit = {}): Promise<any> {
  let resposta: Response;
  try {
    resposta = await fetch(`${API_BASE}${caminho}`, {
      credentials: 'same-origin',
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init.headers ?? {}) },
    });
  } catch {
    throw new ErroAuth('Não foi possível falar com o servidor. Verifique a conexão.', 0);
  }
  let corpo: any = null;
  try { corpo = await resposta.json(); } catch { corpo = null; }
  if (!resposta.ok) {
    const padrao = resposta.status === 401 ? 'Sua sessão terminou. Entre novamente.'
      : resposta.status === 403 ? 'Seu perfil não tem permissão para esta ação.'
        : resposta.status === 404 ? 'O servidor de login não foi encontrado.'
          : 'Servidor indisponível. Tente novamente em instantes.';
    throw new ErroAuth(corpo?.message ?? padrao, resposta.status, corpo?.error);
  }
  return corpo;
}

const servidor = {
  async sessaoAtual(): Promise<UsuarioSessao | null> {
    try {
      const corpo = await requisitar('/api/auth/me');
      return validarUsuario(corpo?.user);
    } catch (erro) {
      if (erro instanceof ErroAuth && erro.status === 401) return null;
      throw erro;
    }
  },
  async entrar(email: string, senha: string): Promise<UsuarioSessao> {
    const corpo = await requisitar('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, senha }) });
    const usuario = validarUsuario(corpo?.user);
    if (!usuario) throw new ErroAuth('Resposta inesperada do servidor.', 500);
    return usuario;
  },
  async sair(): Promise<void> {
    await requisitar('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
  },
  async trocarSenha(senhaAtual: string, novaSenha: string): Promise<UsuarioSessao> {
    const corpo = await requisitar('/api/auth/password', { method: 'POST', body: JSON.stringify({ senhaAtual, novaSenha }) });
    const usuario = validarUsuario(corpo?.user);
    if (!usuario) throw new ErroAuth('Resposta inesperada do servidor.', 500);
    return usuario;
  },
  async listarUsuarios(): Promise<UsuarioGerenciado[]> {
    const corpo = await requisitar('/api/users');
    return Array.isArray(corpo?.users) ? corpo.users : [];
  },
  async criarUsuario(dados: NovoUsuario): Promise<ResultadoComSenha> {
    return requisitar('/api/users', { method: 'POST', body: JSON.stringify(dados) });
  },
  async alterarUsuario(dados: AlteracaoUsuario): Promise<ResultadoComSenha> {
    return requisitar('/api/users', { method: 'PATCH', body: JSON.stringify(dados) });
  },
  async obterPolitica(): Promise<PoliticaAcesso> {
    const corpo = await requisitar('/api/access-policy');
    return normalizarPolitica(corpo?.politica, TODAS_TELAS) ?? POLITICA_PADRAO;
  },
  async salvarPolitica(politica: PoliticaAcesso): Promise<PoliticaAcesso> {
    const corpo = await requisitar('/api/access-policy', { method: 'PUT', body: JSON.stringify({ politica }) });
    return normalizarPolitica(corpo?.politica, TODAS_TELAS) ?? POLITICA_PADRAO;
  },
  async restaurarPolitica(): Promise<PoliticaAcesso> {
    await requisitar('/api/access-policy', { method: 'DELETE' });
    return POLITICA_PADRAO;
  },
};

/* ============================== demo ============================== */

const DEMO_USUARIOS = 'agrosphere.demo.usuarios';
const DEMO_SESSAO = 'agrosphere.demo.sessao';
const DEMO_POLITICA = 'agrosphere.demo.politica-acesso';
export const DEMO_SENHA_PADRAO = 'demo1234';

interface UsuarioDemo extends UsuarioGerenciado { senha: string }

// Só existem no build demo: em produção a lista fica vazia e some do JavaScript.
const SEMENTES_DEMO: UsuarioDemo[] = (__DEMO__ ? [
  { id: 'demo-gerencia', email: 'gerencia@itsagro.com.br', nome: 'Rafael Monteiro', perfil: 'gerencia', empresa: null },
  { id: 'demo-funcionario', email: 'bruno.carvalho@itsagro.com.br', nome: 'Bruno Carvalho', perfil: 'funcionario', empresa: null },
  { id: 'demo-cliente', email: 'logistica@brf.com.br', nome: 'Marcos Lima', perfil: 'cliente', empresa: 'BRF' },
].map((u) => ({
  ...u, perfil: u.perfil as Perfil, trocarSenha: false, ativo: true, senha: DEMO_SENHA_PADRAO,
  criadoEm: '2026-01-05T12:00:00.000Z', ultimoAcesso: null,
})) : []);

export const USUARIOS_DEMO = SEMENTES_DEMO.map(({ senha: _senha, ...u }) => u);

function lerDemo(): UsuarioDemo[] {
  try {
    const bruto = localStorage.getItem(DEMO_USUARIOS);
    const lista = bruto ? JSON.parse(bruto) : null;
    if (Array.isArray(lista) && lista.every((u) => validarUsuario(u))) return lista;
  } catch { /* volta às sementes */ }
  return SEMENTES_DEMO.map((u) => ({ ...u }));
}

function gravarDemo(lista: UsuarioDemo[]) {
  try { localStorage.setItem(DEMO_USUARIOS, JSON.stringify(lista)); } catch { /* memória apenas */ }
}

function semSenha({ senha: _senha, ...usuario }: UsuarioDemo): UsuarioGerenciado {
  return usuario;
}

function senhaDemo(): string {
  const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return `${Array.from(bytes, (b) => alfabeto[b % alfabeto.length]).join('')}7`;
}

function usuarioLogadoDemo(): UsuarioDemo | null {
  let id: string | null = null;
  try { id = localStorage.getItem(DEMO_SESSAO); } catch { id = null; }
  return lerDemo().find((u) => u.id === id && u.ativo) ?? null;
}

function exigirGerenciaDemo() {
  if (usuarioLogadoDemo()?.perfil !== 'gerencia') throw new ErroAuth('Seu perfil não tem permissão para esta ação.', 403);
}

const demo = {
  async sessaoAtual(): Promise<UsuarioSessao | null> {
    const atual = usuarioLogadoDemo();
    return atual ? validarUsuario(atual) : null;
  },
  async entrar(email: string, senha: string): Promise<UsuarioSessao> {
    const lista = lerDemo();
    const usuario = lista.find((u) => u.email === email.trim().toLowerCase());
    if (!usuario || !usuario.ativo || usuario.senha !== senha) throw new ErroAuth('E-mail ou senha incorretos.', 401);
    usuario.ultimoAcesso = new Date().toISOString();
    gravarDemo(lista);
    try { localStorage.setItem(DEMO_SESSAO, usuario.id); } catch { /* sessão só em memória */ }
    return validarUsuario(usuario)!;
  },
  async sair(): Promise<void> {
    try { localStorage.removeItem(DEMO_SESSAO); } catch { /* nada a limpar */ }
  },
  async trocarSenha(senhaAtual: string, novaSenha: string): Promise<UsuarioSessao> {
    const lista = lerDemo();
    const atual = usuarioLogadoDemo();
    const usuario = lista.find((u) => u.id === atual?.id);
    if (!usuario) throw new ErroAuth('Sua sessão terminou. Entre novamente.', 401);
    if (usuario.senha !== senhaAtual) throw new ErroAuth('A senha atual está incorreta.', 400);
    const erro = validarSenhaLocal(novaSenha);
    if (erro) throw new ErroAuth(erro, 400);
    usuario.senha = novaSenha;
    usuario.trocarSenha = false;
    gravarDemo(lista);
    return validarUsuario(usuario)!;
  },
  async listarUsuarios(): Promise<UsuarioGerenciado[]> {
    exigirGerenciaDemo();
    return lerDemo().map(semSenha);
  },
  async criarUsuario(dados: NovoUsuario): Promise<ResultadoComSenha> {
    exigirGerenciaDemo();
    const lista = lerDemo();
    const email = dados.email.trim().toLowerCase();
    if (lista.some((u) => u.email === email)) throw new ErroAuth('Este e-mail já tem um usuário.', 409);
    if (dados.perfil === 'cliente' && !dados.empresa?.trim()) throw new ErroAuth('Informe a empresa do cliente.', 400);
    const senha = senhaDemo();
    const novo: UsuarioDemo = {
      id: crypto.randomUUID(), email, nome: dados.nome.trim(), perfil: dados.perfil,
      empresa: dados.perfil === 'cliente' ? dados.empresa!.trim() : null,
      trocarSenha: true, ativo: true, senha, criadoEm: new Date().toISOString(), ultimoAcesso: null,
    };
    gravarDemo([...lista, novo]);
    return { user: semSenha(novo), senhaProvisoria: senha };
  },
  async alterarUsuario(dados: AlteracaoUsuario): Promise<ResultadoComSenha> {
    exigirGerenciaDemo();
    const lista = lerDemo();
    const usuario = lista.find((u) => u.id === dados.id);
    if (!usuario) throw new ErroAuth('Usuário não encontrado.', 404);
    const proprio = usuarioLogadoDemo()?.id === usuario.id;
    const perfil = dados.perfil ?? usuario.perfil;
    const ativo = dados.ativo ?? usuario.ativo;
    const empresa = dados.empresa !== undefined ? dados.empresa.trim() : usuario.empresa ?? '';
    if (proprio && (perfil !== usuario.perfil || !ativo)) {
      throw new ErroAuth('Você não pode alterar o próprio perfil nem se desativar.', 400);
    }
    if (perfil === 'cliente' && !empresa) throw new ErroAuth('Informe a empresa do cliente.', 400);
    const gerentesAtivos = lista.filter((u) => u.perfil === 'gerencia' && u.ativo).length;
    if (usuario.perfil === 'gerencia' && usuario.ativo && (perfil !== 'gerencia' || !ativo) && gerentesAtivos <= 1) {
      throw new ErroAuth('O sistema precisa de pelo menos uma Gerência ativa.', 400);
    }
    Object.assign(usuario, {
      nome: dados.nome?.trim() || usuario.nome, perfil, ativo, empresa: perfil === 'cliente' ? empresa : null,
    });
    let senhaProvisoria: string | undefined;
    if (dados.resetarSenha) {
      senhaProvisoria = senhaDemo();
      usuario.senha = senhaProvisoria;
      usuario.trocarSenha = true;
    }
    gravarDemo(lista);
    return { user: semSenha(usuario), senhaProvisoria };
  },
  async obterPolitica(): Promise<PoliticaAcesso> {
    try {
      const bruta: unknown = JSON.parse(localStorage.getItem(DEMO_POLITICA) ?? 'null');
      return normalizarPolitica(bruta, TODAS_TELAS) ?? POLITICA_PADRAO;
    } catch {
      return POLITICA_PADRAO;
    }
  },
  async salvarPolitica(politica: PoliticaAcesso): Promise<PoliticaAcesso> {
    if (usuarioLogadoDemo()?.perfil !== 'gerencia') throw new ErroAuth('Seu perfil não tem permissão para esta ação.', 403);
    const limpa = normalizarPolitica(politica, TODAS_TELAS) ?? POLITICA_PADRAO;
    try { localStorage.setItem(DEMO_POLITICA, JSON.stringify(limpa)); } catch { /* sem armazenamento */ }
    return limpa;
  },
  async restaurarPolitica(): Promise<PoliticaAcesso> {
    if (usuarioLogadoDemo()?.perfil !== 'gerencia') throw new ErroAuth('Seu perfil não tem permissão para esta ação.', 403);
    try { localStorage.removeItem(DEMO_POLITICA); } catch { /* nada a limpar */ }
    return POLITICA_PADRAO;
  },
};

/** Mesmas regras de senha do servidor, para avisar antes de enviar. */
export function validarSenhaLocal(senha: string): string | null {
  if (senha.length < 8) return 'A senha precisa ter pelo menos 8 caracteres.';
  if (!/[A-Za-z]/.test(senha) || !/[0-9]/.test(senha)) return 'Use letras e números na senha.';
  return null;
}

export const authApi = AUTH_MODE === 'demo' ? demo : servidor;
