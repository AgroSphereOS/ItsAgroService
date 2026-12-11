import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Carrega o .env da raiz do projeto sem sobrescrever variáveis já definidas. */
export function carregarEnv() {
  const caminho = join(ROOT, '.env');
  if (!existsSync(caminho)) return;
  for (const linha of readFileSync(caminho, 'utf8').split(/\r?\n/)) {
    const recortada = linha.trim();
    if (!recortada || recortada.startsWith('#') || !recortada.includes('=')) continue;
    const posicao = recortada.indexOf('=');
    const chave = recortada.slice(0, posicao).trim();
    const valor = recortada.slice(posicao + 1).trim();
    if (!(chave in process.env)) process.env[chave] = valor;
  }
}
