/**
 * Aplica as migrações SQL no banco Neon, em ordem (0001, 0002, ...).
 *
 * Uso (no terminal do VS Code, na pasta do projeto):
 *   node db/migrate.mjs
 *
 * Lê a DATABASE_URL do arquivo .env local. No Vercel, a variável equivalente
 * é configurada no painel (não é preciso rodar este script lá).
 * Todas as migrações usam IF NOT EXISTS: rodar de novo é seguro.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { carregarEnv, ROOT } from './env.mjs';

carregarEnv();

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL não encontrada. Crie o arquivo .env a partir do .env.example.');
  process.exit(1);
}

const { neon } = await import('@neondatabase/serverless');
const sql = neon(url);

const pasta = join(ROOT, 'db', 'migrations');
const arquivos = readdirSync(pasta).filter((nome) => nome.endsWith('.sql')).sort();

console.log('Conectando ao Neon...');
for (const arquivo of arquivos) {
  const script = readFileSync(join(pasta, arquivo), 'utf8')
    .split('\n')
    .filter((linha) => !linha.trim().startsWith('--'))
    .join('\n');
  const comandos = script.split(/;\s*(?:\n|$)/).map((comando) => comando.trim()).filter(Boolean);
  console.log(`\n${arquivo}`);
  for (const comando of comandos) {
    await sql.query(comando);
    const resumo = comando.split('\n')[0].replace(/\s*\($/, '');
    console.log('  OK:', resumo);
  }
}

const tabelas = await sql`
  SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename
`;
console.log('\nTabelas no banco:', tabelas.map((t) => t.tablename).join(', '));
const [{ total }] = await sql`SELECT COUNT(*)::int AS total FROM records`;
console.log('Registros sincronizados:', total);
const [{ gerentes }] = await sql`SELECT COUNT(*)::int AS gerentes FROM app_users WHERE perfil = 'gerencia' AND ativo = TRUE`;
if (!gerentes) {
  console.log('\nNenhum usuário de Gerência ainda. Crie o primeiro com:');
  console.log('  node db/criar-gerente.mjs seu@email.com "Seu Nome"');
} else {
  console.log(`Usuários de Gerência ativos: ${gerentes}`);
}
