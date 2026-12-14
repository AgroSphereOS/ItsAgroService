/**
 * Importa os dados iniciais (db/dados/semente.json) para o banco Neon.
 *
 * Uso (na pasta do projeto, depois de `npm run db:migrate`):
 *   npm run db:importar
 *
 * - Cadastros (clientes, funcionários, contas...) entram na tabela `records`.
 *   Registros que já existem no banco NÃO são sobrescritos: rodar de novo
 *   nunca desfaz edições feitas pelo sistema.
 * - Painéis e listas de apoio entram na tabela `app_dados`. Esses sim são
 *   substituídos pelo conteúdo do arquivo (é a forma de atualizá-los).
 *
 * Para importar só os painéis:  npm run db:importar -- --so-painel
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { carregarEnv, ROOT } from './env.mjs';

carregarEnv();
const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL não encontrada. Crie o arquivo .env a partir do .env.example.');
  process.exit(1);
}

const soPainel = process.argv.includes('--so-painel');
const semente = JSON.parse(readFileSync(join(ROOT, 'db', 'dados', 'semente.json'), 'utf8'));
const { neon } = await import('@neondatabase/serverless');
const sql = neon(url);

const [{ existe }] = await sql`SELECT to_regclass('public.app_dados') IS NOT NULL AS existe`;
if (!existe) {
  console.error('A tabela app_dados não existe. Rode antes: npm run db:migrate');
  process.exit(1);
}

console.log('Conectando ao Neon...');

if (!soPainel) {
  let novos = 0;
  let mantidos = 0;
  for (const [entidade, lista] of Object.entries(semente.colecoes)) {
    for (const registro of lista) {
      const linhas = await sql`
        INSERT INTO records (entity, id, data, updated_at)
        VALUES (${entidade}, ${String(registro.id)}, ${JSON.stringify(registro)}::jsonb, NOW())
        ON CONFLICT (entity, id) DO NOTHING
        RETURNING id`;
      if (linhas.length) novos += 1; else mantidos += 1;
    }
    console.log(`  ${entidade}: ${lista.length} registros`);
  }
  console.log(`Cadastros: ${novos} novos, ${mantidos} já existiam (mantidos como estão).`);
}

for (const [chave, data] of [['painel', semente.painel], ['auxiliares', semente.auxiliares]]) {
  await sql`
    INSERT INTO app_dados (chave, data, atualizado_em) VALUES (${chave}, ${JSON.stringify(data)}::jsonb, NOW())
    ON CONFLICT (chave) DO UPDATE SET data = EXCLUDED.data, atualizado_em = NOW()`;
  console.log(`Painel "${chave}" atualizado.`);
}
console.log('\nPronto. Os dados agora vêm do banco.');
