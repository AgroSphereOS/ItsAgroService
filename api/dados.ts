import { getSql } from './_db';
import { exigirUsuario, responder } from './_auth';
import { filtrarPainel } from '../src/config/dados-acesso';

/**
 * GET /api/dados — dados dos painéis para o usuário logado.
 *
 * O servidor recorta tudo pelo perfil antes de responder:
 * - conjuntos de telas que o perfil não abre chegam vazios;
 * - o perfil Cliente recebe só as ordens de serviço da própria empresa.
 * Assim nenhum dado de outro cliente chega ao navegador.
 */
export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    responder(res, 405, { ok: false, error: 'method_not_allowed' });
    return;
  }
  try {
    const usuario = await exigirUsuario(req, res);
    if (!usuario) return;
    const sql = await getSql();
    const linhas = await sql`SELECT chave, data FROM app_dados WHERE chave IN ('painel', 'auxiliares')`;
    const porChave = Object.fromEntries(linhas.map((linha: any) => [String(linha.chave), linha.data]));
    const painel = porChave.painel && typeof porChave.painel === 'object' ? porChave.painel : {};
    responder(res, 200, {
      ok: true,
      painel: filtrarPainel(painel, usuario.perfil, usuario.empresa),
      auxiliares: porChave.auxiliares ?? {},
    });
  } catch {
    responder(res, 503, { ok: false, error: 'indisponivel' });
  }
}
