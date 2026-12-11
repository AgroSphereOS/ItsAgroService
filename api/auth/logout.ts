import { encerrarSessao, origemConfiavel, responder } from '../_auth';

/** POST /api/auth/logout — encerra a sessão atual e apaga o cookie. */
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
    await encerrarSessao(req, res);
    responder(res, 200, { ok: true });
  } catch {
    responder(res, 503, { ok: false, error: 'indisponivel' });
  }
}
