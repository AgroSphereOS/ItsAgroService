import { randomBytes, randomUUID } from 'node:crypto';
import { getSql } from './_db';
import {
  encerrarSessoesDoUsuario, exigirUsuario, gerarHashSenha, lerCorpo, normalizarEmail, responder,
} from './_auth';
import { isPerfil, type Perfil } from '../src/config/access';

/**
 * Gestão de usuários — somente Gerência.
 *
 * GET   /api/users                   lista os usuários
 * POST  /api/users { nome, email, perfil, empresa? }
 *       cria o usuário e devolve UMA vez a senha provisória
 * PATCH /api/users { id, nome?, perfil?, empresa?, ativo?, resetarSenha? }
 *
 * Regras: cliente precisa de empresa vinculada; ninguém altera o próprio
 * perfil nem se desativa; o sistema nunca fica sem uma Gerência ativa.
 * Mudar perfil, desativar ou resetar senha encerra as sessões do usuário.
 */

interface UsuarioLista {
  id: string;
  email: string;
  nome: string;
  perfil: Perfil;
  empresa: string | null;
  ativo: boolean;
  trocarSenha: boolean;
  criadoEm: string;
  ultimoAcesso: string | null;
}

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';

function senhaProvisoria(): string {
  for (;;) {
    const bytes = randomBytes(12);
    const senha = Array.from(bytes, (b) => ALFABETO[b % ALFABETO.length]).join('');
    if (/[A-Za-z]/.test(senha) && /[0-9]/.test(senha)) return senha;
  }
}

function paraLista(linha: any): UsuarioLista {
  return {
    id: String(linha.id),
    email: String(linha.email),
    nome: String(linha.nome),
    perfil: linha.perfil,
    empresa: linha.empresa ?? null,
    ativo: Boolean(linha.ativo),
    trocarSenha: Boolean(linha.trocar_senha),
    criadoEm: new Date(linha.criado_em).toISOString(),
    ultimoAcesso: linha.ultimo_acesso ? new Date(linha.ultimo_acesso).toISOString() : null,
  };
}

function limparTexto(valor: unknown, max: number): string | null {
  if (typeof valor !== 'string') return null;
  const limpo = valor.trim().replace(/\s+/g, ' ');
  return limpo && limpo.length <= max ? limpo : null;
}

export default async function handler(req: any, res: any) {
  try {
    const gerente = await exigirUsuario(req, res, ['gerencia']);
    if (!gerente) return;
    const sql = await getSql();

    if (req.method === 'GET') {
      const linhas = await sql`
        SELECT id, email, nome, perfil, empresa, ativo, trocar_senha, criado_em, ultimo_acesso
        FROM app_users ORDER BY ativo DESC, perfil, nome`;
      responder(res, 200, { ok: true, users: linhas.map(paraLista) });
      return;
    }

    const corpo = lerCorpo(req);

    if (req.method === 'POST') {
      const nome = limparTexto(corpo.nome, 120);
      const email = normalizarEmail(corpo.email);
      const perfil = corpo.perfil;
      const empresa = limparTexto(corpo.empresa, 160);
      if (!nome || !email || !isPerfil(perfil)) {
        responder(res, 400, { ok: false, error: 'dados_invalidos', message: 'Preencha nome, e-mail válido e perfil.' });
        return;
      }
      if (perfil === 'cliente' && !empresa) {
        responder(res, 400, { ok: false, error: 'empresa_obrigatoria', message: 'Informe a empresa do cliente.' });
        return;
      }
      const [existe] = await sql`SELECT 1 FROM app_users WHERE email = ${email}`;
      if (existe) {
        responder(res, 409, { ok: false, error: 'email_em_uso', message: 'Este e-mail já tem um usuário.' });
        return;
      }
      const senha = senhaProvisoria();
      const [linha] = await sql`
        INSERT INTO app_users (id, email, nome, perfil, empresa, senha_hash, trocar_senha)
        VALUES (${randomUUID()}, ${email}, ${nome}, ${perfil}, ${perfil === 'cliente' ? empresa : null}, ${await gerarHashSenha(senha)}, TRUE)
        RETURNING id, email, nome, perfil, empresa, ativo, trocar_senha, criado_em, ultimo_acesso`;
      responder(res, 201, { ok: true, user: paraLista(linha), senhaProvisoria: senha });
      return;
    }

    if (req.method === 'PATCH') {
      const id = typeof corpo.id === 'string' ? corpo.id : '';
      const [atual] = await sql`SELECT id, perfil, empresa, nome, ativo FROM app_users WHERE id = ${id}`;
      if (!atual) {
        responder(res, 404, { ok: false, error: 'nao_encontrado', message: 'Usuário não encontrado.' });
        return;
      }

      const proprio = atual.id === gerente.id;
      const nome = corpo.nome === undefined ? atual.nome : limparTexto(corpo.nome, 120);
      const perfil: unknown = corpo.perfil === undefined ? atual.perfil : corpo.perfil;
      const ativo = corpo.ativo === undefined ? Boolean(atual.ativo) : corpo.ativo === true;
      const empresaInformada = corpo.empresa === undefined ? atual.empresa : limparTexto(corpo.empresa, 160);
      const resetarSenha = corpo.resetarSenha === true;

      if (!nome || !isPerfil(perfil)) {
        responder(res, 400, { ok: false, error: 'dados_invalidos', message: 'Nome e perfil são obrigatórios.' });
        return;
      }
      if (perfil === 'cliente' && !empresaInformada) {
        responder(res, 400, { ok: false, error: 'empresa_obrigatoria', message: 'Informe a empresa do cliente.' });
        return;
      }
      if (proprio && (perfil !== atual.perfil || !ativo)) {
        responder(res, 400, { ok: false, error: 'auto_alteracao', message: 'Você não pode alterar o próprio perfil nem se desativar.' });
        return;
      }
      const deixaDeSerGerente = atual.perfil === 'gerencia' && atual.ativo && (perfil !== 'gerencia' || !ativo);
      if (deixaDeSerGerente) {
        const [{ total }] = await sql`SELECT COUNT(*)::int AS total FROM app_users WHERE perfil = 'gerencia' AND ativo = TRUE`;
        if (total <= 1) {
          responder(res, 400, { ok: false, error: 'ultimo_gerente', message: 'O sistema precisa de pelo menos uma Gerência ativa.' });
          return;
        }
      }

      const senha = resetarSenha ? senhaProvisoria() : null;
      const empresa = perfil === 'cliente' ? empresaInformada : null;
      const [linha] = senha
        ? await sql`UPDATE app_users SET nome = ${nome}, perfil = ${perfil}, empresa = ${empresa}, ativo = ${ativo},
            senha_hash = ${await gerarHashSenha(senha)}, trocar_senha = TRUE, atualizado_em = NOW()
            WHERE id = ${id} RETURNING id, email, nome, perfil, empresa, ativo, trocar_senha, criado_em, ultimo_acesso`
        : await sql`UPDATE app_users SET nome = ${nome}, perfil = ${perfil}, empresa = ${empresa}, ativo = ${ativo},
            atualizado_em = NOW()
            WHERE id = ${id} RETURNING id, email, nome, perfil, empresa, ativo, trocar_senha, criado_em, ultimo_acesso`;

      const mudouAcesso = perfil !== atual.perfil || !ativo || empresa !== atual.empresa || Boolean(senha);
      if (mudouAcesso) await encerrarSessoesDoUsuario(id);

      responder(res, 200, { ok: true, user: paraLista(linha), ...(senha ? { senhaProvisoria: senha } : {}) });
      return;
    }

    responder(res, 405, { ok: false, error: 'method_not_allowed' });
  } catch {
    responder(res, 503, { ok: false, error: 'indisponivel' });
  }
}
