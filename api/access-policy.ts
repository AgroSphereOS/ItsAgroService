import { getSql } from './_db';
import { exigirUsuario, lerCorpo, responder } from './_auth';
import { POLITICA_PADRAO, TODAS_TELAS, definirPoliticaAcesso, normalizarPolitica, politicaAcesso } from '../src/config/access';

/**
 * Política de acessos (telas, cadastros e relatórios por perfil).
 *
 * GET  /api/access-policy           qualquer usuário logado: a política em vigor
 *                                   (o site usa para montar menus e permissões)
 * PUT  /api/access-policy { politica }   somente Gerência: grava a nova política
 * DELETE /api/access-policy         somente Gerência: volta ao padrão de fábrica
 *
 * O servidor descarta o que não pode ser liberado (telas de gestão de
 * usuários, escrita sem leitura etc.) antes de gravar.
 */
export default async function handler(req: any, res: any) {
  try {
    if (req.method === 'GET') {
      const usuario = await exigirUsuario(req, res);
      if (!usuario) return;
      return responder(res, 200, { ok: true, politica: politicaAcesso(), padrao: POLITICA_PADRAO });
    }

    if (req.method === 'PUT') {
      const usuario = await exigirUsuario(req, res, ['gerencia']);
      if (!usuario) return;
      const corpo = lerCorpo(req);
      const politica = normalizarPolitica(corpo.politica, TODAS_TELAS);
      if (!politica) return responder(res, 400, { ok: false, error: 'politica_invalida', message: 'Política em formato inválido.' });
      const sql = await getSql();
      await sql`
        INSERT INTO app_access_policy (id, data, updated_at, updated_by)
        VALUES (1, ${JSON.stringify(politica)}::jsonb, NOW(), ${usuario.id})
        ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW(), updated_by = EXCLUDED.updated_by`;
      definirPoliticaAcesso(politica);
      return responder(res, 200, { ok: true, politica });
    }

    if (req.method === 'DELETE') {
      const usuario = await exigirUsuario(req, res, ['gerencia']);
      if (!usuario) return;
      const sql = await getSql();
      await sql`DELETE FROM app_access_policy WHERE id = 1`;
      definirPoliticaAcesso(POLITICA_PADRAO);
      return responder(res, 200, { ok: true, politica: POLITICA_PADRAO });
    }

    res.setHeader('Allow', 'GET, PUT, DELETE');
    return responder(res, 405, { ok: false, error: 'metodo_nao_permitido' });
  } catch {
    return responder(res, 500, { ok: false, error: 'erro_interno', message: 'Não foi possível salvar a política agora.' });
  }
}
