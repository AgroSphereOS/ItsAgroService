import { test, expect, type Page } from '@playwright/test';
import { plural, qtd } from '../src/utils/plural';

test('plural do português nas contagens', () => {
  expect(qtd(1, 'conta')).toBe('1 conta');
  expect(qtd(5, 'conta')).toBe('5 contas');
  expect(qtd(0, 'cartão')).toBe('0 cartões');
  expect(qtd(2, 'mês')).toBe('2 meses');
  expect(qtd(3, 'registro atualizado')).toBe('3 registros atualizados');
  expect(qtd(1200, 'fornecedor', 'fornecedores')).toBe('1.200 fornecedores');
  expect(plural(1, 'sairá', 'sairão')).toBe('sairá');
});

async function entrarComo(page: Page, nome: RegExp) {
  await page.goto('/');
  await page.getByRole('button', { name: nome }).click();
  await expect(page.locator('main h1')).toHaveText('Início');
}

test('busca e ordenação vão para o link e voltam ao abrir o link', async ({ page }) => {
  await entrarComo(page, /Rafael Monteiro/);
  await page.goto('/pessoas/clientes');
  await page.getByPlaceholder('Buscar por razão social, CNPJ ou cidade...').fill('adm');
  await expect.poll(() => new URL(page.url()).searchParams.get('clientes.q')).toBe('adm');
  const link = page.url();
  await page.goto('/');
  await page.goto(link);
  await expect(page.getByPlaceholder('Buscar por razão social, CNPJ ou cidade...')).toHaveValue('adm');
  await expect(page.locator('.data-row').first()).toContainText('ADM');
});

test('visão salva volta com um clique e fica por usuário', async ({ page }) => {
  await entrarComo(page, /Rafael Monteiro/);
  await page.goto('/pessoas/clientes');
  const busca = page.getByPlaceholder('Buscar por razão social, CNPJ ou cidade...');
  await busca.fill('sorriso');
  await page.getByRole('button', { name: 'Visões' }).click();
  await page.getByLabel('Nome da visão').fill('Clientes de Sorriso');
  await page.getByRole('button', { name: 'Salvar', exact: true }).click();
  // O botão passa a mostrar a visão ativa.
  await expect(page.locator('.visoes > .table-filter-toggle-btn')).toHaveText('Clientes de Sorriso');
  await page.keyboard.press('Escape');
  await busca.fill('');
  await page.locator('.visoes > .table-filter-toggle-btn').click();
  await page.getByRole('dialog', { name: 'Visões salvas' }).getByRole('button', { name: 'Clientes de Sorriso', exact: true }).click();
  await expect(busca).toHaveValue('sorriso');
});

test('histórico da ficha mostra campo, valor antigo e novo, com autor', async ({ page }) => {
  await entrarComo(page, /Rafael Monteiro/);
  await page.goto('/pessoas/clientes');
  await page.locator('.data-row', { hasText: 'ADM DO BRASIL LTDA' }).first().click();
  const ficha = page.locator('.ficha-painel');
  await ficha.getByRole('button', { name: 'Editar Telefone' }).click();
  await page.locator('#ficha-telefone').fill('(65) 3333-4444');
  await page.keyboard.press('Enter');
  await ficha.getByRole('tab', { name: /Histórico/ }).click();
  const item = ficha.locator('.ficha-historico > li').first();
  await expect(item).toContainText('Rafael Monteiro');
  await expect(item).toContainText('Telefone');
  await expect(item.locator('del')).toHaveText('(11) 5185-3649');
  await expect(item.locator('ins')).toHaveText('(65) 3333-4444');
  // A trilha geral recebe um registro só, já detalhado.
  const logs = await page.evaluate(() => JSON.parse(localStorage.getItem('agrosphere.audit-logs') ?? '[]'));
  const daAlteracao = logs.filter((l: any) => /Clientes|Ficha do cliente/.test(`${l.acao} ${l.descricao}`) && l.tipo === 'edicao');
  expect(daAlteracao).toHaveLength(1);
  expect(daAlteracao[0].alteracoes[0]).toEqual({ campo: 'Telefone', de: '(11) 5185-3649', para: '(65) 3333-4444' });
});

test('barra de status mostra conexão, sessão e versão; páginas sem frase de efeito', async ({ page }) => {
  await entrarComo(page, /Bruno Carvalho/);
  const barra = page.getByRole('contentinfo', { name: 'Barra de status' });
  await expect(barra).toContainText('Dados neste navegador');
  await expect(barra).toContainText('Bruno Carvalho · Funcionário');
  await page.goto('/pessoas/produtores');
  await expect(page.locator('.page-heading p:not(.page-heading-meta)')).toHaveCount(0);
});
