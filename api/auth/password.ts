import { getSql } from '../_db';
import {
  conferirSenha, encerrarSessoesDoUsuario, exigirUsuario, gerarHashSenha, lerCorpo, responder,
  tokenDaRequisicao, validarSenhaNova,
} from '../_auth';

/**
 * POST /api/auth/password { senhaAtual, novaSenha }
 * Troca a própria senha. Encerra as outras sessões do usuário.
 */
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    responder(res, 405, { ok: false, error: 'method_not_allowed' });
    return;
  }
  try {
    const usuario = await exigirUsuario(req, res, undefined, { permitirSenhaPendente: true });
    if (!usuario) return;
    const corpo = lerCorpo(req);
    const senhaAtual = typeof corpo.senhaAtual === 'string' ? corpo.senhaAtual : '';
    const erro = validarSenhaNova(corpo.novaSenha);
    if (erro) {
      responder(res, 400, { ok: false, error: 'senha_fraca', message: erro });
      return;
    }
    const novaSenha = corpo.novaSenha as string;
    if (novaSenha === senhaAtual) {
      responder(res, 400, { ok: false, error: 'senha_repetida', message: 'Escolha uma senha diferente da atual.' });
      return;
    }

    const sql = await getSql();
    const [linha] = await sql`SELECT senha_hash FROM app_users WHERE id = ${usuario.id}`;
    if (!linha || !(await conferirSenha(senhaAtual, linha.senha_hash))) {
      responder(res, 400, { ok: false, error: 'senha_atual_incorreta', message: 'A senha atual está incorreta.' });
      return;
    }

    await sql`UPDATE app_users SET senha_hash = ${await gerarHashSenha(novaSenha)}, trocar_senha = FALSE, atualizado_em = NOW()
      WHERE id = ${usuario.id}`;
    await encerrarSessoesDoUsuario(usuario.id, tokenDaRequisicao(req));
    responder(res, 200, { ok: true, user: { ...usuario, trocarSenha: false } });
  } catch {
    responder(res, 503, { ok: false, error: 'indisponivel' });
  }
}
