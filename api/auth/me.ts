import { responder, usuarioDaSessao } from '../_auth';

/** GET /api/auth/me — usuário da sessão atual (401 quando não há sessão). */
export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    responder(res, 405, { ok: false, error: 'method_not_allowed' });
    return;
  }
  try {
    const usuario = await usuarioDaSessao(req);
    if (!usuario) {
      responder(res, 401, { ok: false, error: 'nao_autenticado' });
      return;
    }
    responder(res, 200, { ok: true, user: usuario });
  } catch {
    responder(res, 503, { ok: false, error: 'indisponivel' });
  }
}
