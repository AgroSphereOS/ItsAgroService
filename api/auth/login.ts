import { getSql } from '../_db';
import {
  conferirSenha, criarSessao, ipDaRequisicao, lerCorpo, linhaParaUsuario, normalizarEmail,
  obterHashFicticio, origemConfiavel, responder,
} from '../_auth';

const JANELA_MIN = 15;
const MAX_FALHAS_EMAIL = 5;
const MAX_FALHAS_IP = 30;

/**
 * POST /api/auth/login { email, senha }
 *
 * Resposta igual para e-mail inexistente, senha errada ou usuário inativo,
 * para não revelar quais e-mails têm conta. Após 5 falhas em 15 minutos o
 * e-mail fica bloqueado temporariamente (30 falhas por IP).
 */
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    responder(res, 405, { ok: false, error: 'method_not_allowed' });
    return;
  }
  if (!origemConfiavel(req)) {
    responder(res, 403, { ok: false, error: 'origem_invalida' });
    return;
  }
  try {
    const sql = await getSql();
    const corpo = lerCorpo(req);
    const email = normalizarEmail(corpo.email);
    const senha = typeof corpo.senha === 'string' ? corpo.senha : '';
    const ip = ipDaRequisicao(req);

    if (!email || !senha || senha.length > 200) {
      responder(res, 400, { ok: false, error: 'dados_invalidos', message: 'Informe e-mail e senha.' });
      return;
    }

    const [{ falhas_email, falhas_ip }] = await sql`
      SELECT
        COUNT(*) FILTER (WHERE email = ${email} AND NOT sucesso)::int AS falhas_email,
        COUNT(*) FILTER (WHERE ip = ${ip} AND NOT sucesso)::int AS falhas_ip
      FROM app_login_attempts
      WHERE criado_em > NOW() - (${JANELA_MIN} || ' minutes')::interval`;
    if (falhas_email >= MAX_FALHAS_EMAIL || falhas_ip >= MAX_FALHAS_IP) {
      responder(res, 429, {
        ok: false, error: 'muitas_tentativas',
        message: `Muitas tentativas. Aguarde ${JANELA_MIN} minutos e tente de novo.`,
      });
      return;
    }

    const [linha] = await sql`
      SELECT id, email, nome, perfil, empresa, trocar_senha, senha_hash, ativo
      FROM app_users WHERE email = ${email} LIMIT 1`;
    const hash = linha?.senha_hash ?? await obterHashFicticio();
    const senhaConfere = await conferirSenha(senha, hash);
    const usuario = linha && linha.ativo && senhaConfere ? linhaParaUsuario(linha) : null;

    await sql`INSERT INTO app_login_attempts (email, ip, sucesso) VALUES (${email}, ${ip}, ${Boolean(usuario)})`;
    await sql`DELETE FROM app_login_attempts WHERE criado_em < NOW() - INTERVAL '7 days'`;

    if (!usuario) {
      responder(res, 401, { ok: false, error: 'credenciais_invalidas', message: 'E-mail ou senha incorretos.' });
      return;
    }

    await criarSessao(req, res, usuario.id);
    await sql`UPDATE app_users SET ultimo_acesso = NOW() WHERE id = ${usuario.id}`;
    responder(res, 200, { ok: true, user: usuario });
  } catch {
    responder(res, 503, { ok: false, error: 'indisponivel', message: 'Servidor indisponível. Tente novamente.' });
  }
}
