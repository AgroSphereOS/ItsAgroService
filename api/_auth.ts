import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual, type BinaryLike, type ScryptOptions } from 'node:crypto';
import { POLITICA_PADRAO, TODAS_TELAS, definirPoliticaAcesso, isPerfil, normalizarPolitica, type Perfil } from '../src/config/access';

function neonEndpoint(url: string): string {
  const host = new URL(url).hostname;
  const indice = host.indexOf('.');
  if (indice < 0) throw new Error('Host Neon inválido.');
  return `https://api.${host.slice(indice + 1)}/sql`;
}

export async function neonSql(strings: TemplateStringsArray, ...inserts: unknown[]): Promise<Record<string, unknown>[]> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL não configurada.');
  let query = '';
  const params: unknown[] = [];
  for (let i = 0; i < strings.length; i += 1) {
    query += strings[i];
    if (i < inserts.length) {
      const valor = inserts[i];
      if (Array.isArray(valor)) {
        params.push(`{${valor.map((item) => `"${String(item).replace(/"/g, '\\"')}"`).join(',')}}`);
      } else if (valor instanceof Date) {
        params.push(valor.toISOString());
      } else {
        params.push(valor);
      }
      query += `$${params.length}`;
    }
  }
  const resposta = await fetch(neonEndpoint(url), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Neon-Connection-String': url,
      'Neon-Raw-Text-Output': 'true',
      'Neon-Array-Mode': 'true',
    },
    body: JSON.stringify({ query, params }),
  });
  if (!resposta.ok) throw new Error(`Neon HTTP ${resposta.status}`);
  const dados = await resposta.json() as { fields?: { name: string }[]; rows?: unknown[][] };
  const campos = dados.fields ?? [];
  return (dados.rows ?? []).map((linha) =>
    Object.fromEntries(campos.map((campo, indice) => [campo.name, linha[indice]])),
  );
}

/**
 * Autenticação do servidor.
 *
 * - Senhas: scrypt com sal aleatório. A senha nunca é guardada nem registrada.
 * - Sessão: token aleatório de 256 bits num cookie HttpOnly. O banco guarda só
 *   o SHA-256 do token, então um vazamento da tabela não abre sessões.
 * - Toda requisição que altera dados confere a origem (proteção CSRF).
 */

export const COOKIE_SESSAO = 'its_session';
const DURACAO_SESSAO_MS = 12 * 60 * 60 * 1000; // 12 horas
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

export interface UsuarioSessao {
  id: string;
  email: string;
  nome: string;
  perfil: Perfil;
  empresa: string | null;
  trocarSenha: boolean;
}

function scrypt(senha: BinaryLike, sal: BinaryLike, tamanho: number, opcoes: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCb(senha, sal, tamanho, opcoes, (erro, chave) => (erro ? reject(erro) : resolve(chave)));
  });
}

export async function gerarHashSenha(senha: string): Promise<string> {
  const sal = randomBytes(16);
  const chave = await scrypt(senha.normalize('NFKC'), sal, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${sal.toString('base64')}$${chave.toString('base64')}`;
}

export async function conferirSenha(senha: string, armazenado: string): Promise<boolean> {
  const partes = armazenado.split('$');
  if (partes.length !== 6 || partes[0] !== 'scrypt') return false;
  const [, n, r, p, salB64, chaveB64] = partes;
  const esperado = Buffer.from(chaveB64, 'base64');
  const obtido = await scrypt(senha.normalize('NFKC'), Buffer.from(salB64, 'base64'), esperado.length, {
    N: Number(n), r: Number(r), p: Number(p),
  });
  return obtido.length === esperado.length && timingSafeEqual(obtido, esperado);
}

/** Hash usado quando o e-mail não existe, para o tempo de resposta não revelar isso. */
let hashFicticio: Promise<string> | null = null;
export function obterHashFicticio(): Promise<string> {
  hashFicticio ??= gerarHashSenha(randomBytes(12).toString('hex'));
  return hashFicticio;
}

export function validarSenhaNova(senha: unknown): string | null {
  if (typeof senha !== 'string') return 'Informe a senha.';
  if (senha.length < 8) return 'A senha precisa ter pelo menos 8 caracteres.';
  if (senha.length > 200) return 'A senha é longa demais.';
  if (!/[A-Za-z]/.test(senha) || !/[0-9]/.test(senha)) return 'Use letras e números na senha.';
  return null;
}

export function normalizarEmail(email: unknown): string | null {
  if (typeof email !== 'string') return null;
  const limpo = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpo) && limpo.length <= 200 ? limpo : null;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/* ----------------------------- HTTP ----------------------------- */

export function lerCorpo(req: any): Record<string, unknown> {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body || '{}'); } catch { return {}; }
  }
  return typeof req.body === 'object' ? req.body : {};
}

function lerCookies(req: any): Record<string, string> {
  const cabecalho: string = req.headers?.cookie ?? '';
  const cookies: Record<string, string> = {};
  for (const parte of cabecalho.split(';')) {
    const indice = parte.indexOf('=');
    if (indice < 0) continue;
    const bruto = parte.slice(indice + 1).trim();
    try {
      cookies[parte.slice(0, indice).trim()] = decodeURIComponent(bruto);
    } catch {
      // Cookie malformado (ex.: "%" solto) é ignorado em vez de derrubar a requisição.
    }
  }
  return cookies;
}

function ehLocal(req: any): boolean {
  const host = String(req.headers?.host ?? '');
  return /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
}

/**
 * IP do cliente para o limite de tentativas de login.
 * No Vercel, `x-real-ip` é preenchido pela própria plataforma e não pode ser
 * forjado pelo navegador; `x-forwarded-for` só entra como reserva.
 */
export function ipDaRequisicao(req: any): string {
  const real = String(req.headers?.['x-real-ip'] ?? '').trim();
  if (real) return real.slice(0, 64);
  const encaminhado = String(req.headers?.['x-forwarded-for'] ?? '').split(',')[0].trim();
  return (encaminhado || String(req.socket?.remoteAddress ?? 'desconhecido')).slice(0, 64);
}

function montarCookie(valor: string, maxAgeSegundos: number, req: any): string {
  const partes = [
    `${COOKIE_SESSAO}=${encodeURIComponent(valor)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSegundos}`,
  ];
  if (!ehLocal(req)) partes.push('Secure');
  return partes.join('; ');
}

/**
 * Bloqueia requisições que alteram dados vindas de outro site.
 * Navegadores sempre mandam `Origin` em POST/PATCH/DELETE.
 */
export function origemConfiavel(req: any): boolean {
  const metodo = String(req.method ?? 'GET').toUpperCase();
  if (metodo === 'GET' || metodo === 'HEAD') return true;
  // Navegadores atuais dizem de onde veio a requisição; outro site é recusado direto.
  if (String(req.headers?.['sec-fetch-site'] ?? '') === 'cross-site') return false;
  const origem = req.headers?.origin;
  if (!origem) return true;
  try {
    return new URL(String(origem)).host === String(req.headers?.host ?? '');
  } catch {
    return false;
  }
}

export function responder(res: any, status: number, corpo: unknown) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(corpo);
}

/* ---------------------------- sessões ---------------------------- */

export async function criarSessao(req: any, res: any, userId: string) {
  const sql = neonSql;
  const token = randomBytes(32).toString('base64url');
  const expira = new Date(Date.now() + DURACAO_SESSAO_MS);
  await sql`INSERT INTO app_sessions (token_hash, user_id, expira_em) VALUES (${hashToken(token)}, ${userId}, ${expira.toISOString()})`;
  // Limpeza oportunista de sessões vencidas.
  await sql`DELETE FROM app_sessions WHERE expira_em < NOW()`;
  res.setHeader('Set-Cookie', montarCookie(token, Math.floor(DURACAO_SESSAO_MS / 1000), req));
}

export async function encerrarSessao(req: any, res: any) {
  const token = lerCookies(req)[COOKIE_SESSAO];
  if (token) {
    const sql = neonSql;
    await sql`DELETE FROM app_sessions WHERE token_hash = ${hashToken(token)}`;
  }
  res.setHeader('Set-Cookie', montarCookie('', 0, req));
}

export async function encerrarSessoesDoUsuario(userId: string, exceto?: string) {
  const sql = neonSql;
  if (exceto) await sql`DELETE FROM app_sessions WHERE user_id = ${userId} AND token_hash <> ${hashToken(exceto)}`;
  else await sql`DELETE FROM app_sessions WHERE user_id = ${userId}`;
}

export function tokenDaRequisicao(req: any): string | undefined {
  return lerCookies(req)[COOKIE_SESSAO];
}

export function linhaParaUsuario(linha: any): UsuarioSessao | null {
  if (!linha || !isPerfil(linha.perfil)) return null;
  return {
    id: String(linha.id),
    email: String(linha.email),
    nome: String(linha.nome),
    perfil: linha.perfil,
    empresa: linha.empresa ? String(linha.empresa) : null,
    trocarSenha: Boolean(linha.trocar_senha),
  };
}

/** Usuário da sessão atual, ou `null` se não houver sessão válida e ativa. */
export async function usuarioDaSessao(req: any): Promise<UsuarioSessao | null> {
  const token = tokenDaRequisicao(req);
  if (!token || token.length > 200) return null;
  const sql = neonSql;
  const linhas = await sql`
    SELECT u.id, u.email, u.nome, u.perfil, u.empresa, u.trocar_senha
    FROM app_sessions s JOIN app_users u ON u.id = s.user_id
    WHERE s.token_hash = ${hashToken(token)} AND s.expira_em > NOW() AND u.ativo = TRUE
    LIMIT 1`;
  return linhaParaUsuario(linhas[0]);
}

/**
 * Exige sessão válida (e, opcionalmente, um dos perfis). Já responde 401/403
 * e devolve `null` quando a requisição não pode seguir.
 */
export async function exigirUsuario(
  req: any,
  res: any,
  perfis?: Perfil[],
  opcoes: { permitirSenhaPendente?: boolean } = {},
): Promise<UsuarioSessao | null> {
  if (!origemConfiavel(req)) {
    responder(res, 403, { ok: false, error: 'origem_invalida' });
    return null;
  }
  const usuario = await usuarioDaSessao(req);
  if (!usuario) {
    responder(res, 401, { ok: false, error: 'nao_autenticado' });
    return null;
  }
  // Senha provisória: até trocar, a sessão só serve para trocar a senha.
  if (usuario.trocarSenha && !opcoes.permitirSenhaPendente) {
    responder(res, 403, { ok: false, error: 'trocar_senha' });
    return null;
  }
  if (perfis && !perfis.includes(usuario.perfil)) {
    responder(res, 403, { ok: false, error: 'sem_permissao' });
    return null;
  }
  await carregarPoliticaAcesso();
  return usuario;
}

/**
 * Carrega a política de acessos do banco antes de qualquer checagem de
 * permissão. Sem linha (ou antes da migração 0003) vale o padrão de fábrica.
 * A política é global (não depende do usuário), então requisições
 * simultâneas na mesma instância nunca veem a regra de outra pessoa.
 */
export async function carregarPoliticaAcesso() {
  try {
    const sql = neonSql;
    const linhas = await sql`SELECT data FROM app_access_policy WHERE id = 1`;
    definirPoliticaAcesso(linhas[0] ? normalizarPolitica(linhas[0].data, TODAS_TELAS) ?? POLITICA_PADRAO : POLITICA_PADRAO);
  } catch {
    definirPoliticaAcesso(POLITICA_PADRAO);
  }
}
