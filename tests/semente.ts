import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { LocalEmbarqueMapa } from '../src/data/gestao-data';
import type { ContaBancariaRecord } from '../src/data/administracao-data';

/** Dados de exemplo usados pelo modo demo (os mesmos que o banco recebe). */
const semente = JSON.parse(readFileSync(fileURLToPath(new URL('../db/dados/semente.json', import.meta.url)), 'utf8'));

export const LOCAIS_MAPA: LocalEmbarqueMapa[] = semente.painel.LOCAIS_MAPA;
export const INITIAL_CONTAS_BANCARIAS: ContaBancariaRecord[] = semente.colecoes.bank_accounts;
