/**
 * Cria (ou reativa) um usuário de Gerência — use para o PRIMEIRO acesso.
 * Os demais usuários são criados pela própria tela Configurações > Usuários e acessos.
 *
 * Uso:
 *   node db/criar-gerente.mjs seu@email.com "Seu Nome"
 *
 * A senha é pedida no terminal (não aparece na tela e não fica no histórico).
 * Se o e-mail já existir, o usuário vira Gerência ativa e recebe a nova senha.
 */
import { randomBytes, randomUUID, scrypt as scryptCb } from 'node:crypto';
import { createInterface } from 'node:readline';
import { carregarEnv } from './env.mjs';

carregarEnv();

const [emailBruto, ...nomePartes] = process.argv.slice(2);
const email = (emailBruto ?? '').trim().toLowerCase();
const nome = nomePartes.join(' ').trim();

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !nome) {
  console.error('Uso: node db/criar-gerente.mjs seu@email.com "Seu Nome"');
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL não encontrada. Crie o arquivo .env a partir do .env.example.');
  process.exit(1);
}

function perguntarOculto(pergunta) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (texto) => {
      if (texto.includes(pergunta)) process.stdout.write(texto);
    };
    rl.question(pergunta, (resposta) => {
      rl.close();
      process.stdout.write('\n');
      resolve(resposta);
    });
  });
}

function scrypt(senha, sal) {
  return new Promise((resolve, reject) => {
    scryptCb(senha, sal, 64, { N: 16384, r: 8, p: 1 }, (erro, chave) => (erro ? reject(erro) : resolve(chave)));
  });
}

const senha = await perguntarOculto('Senha (mín. 8 caracteres, letras e números): ');
if (senha.length < 8 || !/[A-Za-z]/.test(senha) || !/[0-9]/.test(senha)) {
  console.error('Senha fraca: use pelo menos 8 caracteres, com letras e números.');
  process.exit(1);
}
const confirmacao = await perguntarOculto('Repita a senha: ');
if (confirmacao !== senha) {
  console.error('As senhas não conferem.');
  process.exit(1);
}

const sal = randomBytes(16);
const chave = await scrypt(senha.normalize('NFKC'), sal);
const hash = `scrypt$16384$8$1$${sal.toString('base64')}$${chave.toString('base64')}`;

const { neon } = await import('@neondatabase/serverless');
const sql = neon(process.env.DATABASE_URL);

await sql`
  INSERT INTO app_users (id, email, nome, perfil, empresa, senha_hash, trocar_senha, ativo)
  VALUES (${randomUUID()}, ${email}, ${nome}, 'gerencia', NULL, ${hash}, FALSE, TRUE)
  ON CONFLICT (email) DO UPDATE SET
    nome = EXCLUDED.nome, perfil = 'gerencia', empresa = NULL, senha_hash = EXCLUDED.senha_hash,
    trocar_senha = FALSE, ativo = TRUE, atualizado_em = NOW()`;
await sql`DELETE FROM app_sessions WHERE user_id = (SELECT id FROM app_users WHERE email = ${email})`;

console.log(`\nPronto. ${nome} <${email}> é Gerência e já pode entrar no sistema.`);
