import { test, expect, type Page } from '@playwright/test';
import {
  POLITICA_PADRAO, TODAS_TELAS, definirPoliticaAcesso, nivelTela, normalizarPolitica, podeEscreverEntidade, podeLerEntidade,
} from '../src/config/access';

/* ---------------------- política (sem navegador) ---------------------- */

test.afterEach(() => definirPoliticaAcesso(null));

test('política editável descarta o que não pode ser liberado', () => {
  const p = normalizarPolitica({
    telas: { funcionario: { users: 'editar', activity: 'ver', suppliers: 'ver', inexistente: 'editar', home: 'editar', clients: 'qualquer' } },
    leitura: { funcionario: ['suppliers', 'users', 'nao_existe'], cliente: [] },
    escrita: { funcionario: ['suppliers', 'clients'], cliente: ['services'] },
    relatorios: { funcionario: ['faturamento', 'falso'] },
  }, TODAS_TELAS)!;
  expect(p.telas.funcionario).toEqual({ suppliers: 'ver' });
  expect(p.leitura.funcionario).toEqual(['suppliers']);
  // Escrita exige leitura: clients e services caem.
  expect(p.escrita.funcionario).toEqual(['suppliers']);
  expect(p.escrita.cliente).toEqual([]);
  expect(p.relatorios.funcionario).toEqual(['faturamento']);
  expect(normalizarPolitica('lixo', TODAS_TELAS)).toBeNull();
});

test('a política em vigor muda telas e dados; gerência e telas fixas não mudam', () => {
  expect(nivelTela('funcionario', 'suppliers')).toBeNull();
  const p = structuredClone(POLITICA_PADRAO);
  p.telas.funcionario.suppliers = 'editar';
  p.leitura.funcionario.push('suppliers');
  p.escrita.funcionario.push('suppliers');
  delete p.telas.funcionario.producers;
  definirPoliticaAcesso(p);
  expect(nivelTela('funcionario', 'suppliers')).toBe('editar');
  expect(nivelTela('funcionario', 'producers')).toBeNull();
  expect(podeEscreverEntidade('funcionario', 'suppliers')).toBe(true);
  expect(nivelTela('funcionario', 'home')).toBe('ver');
  expect(nivelTela('funcionario', 'users')).toBeNull();
  expect(podeLerEntidade('funcionario', 'users')).toBe(false);
  expect(nivelTela('gerencia', 'users')).toBe('editar');
});

/* ------------------------- interface (demo) ------------------------- */

async function entrarComo(page: Page, nome: RegExp) {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('Entrar');
  await page.getByRole('button', { name: nome }).click();
  await expect(page.locator('main h1')).toHaveText('Início');
}

async function sair(page: Page, nome: RegExp) {
  await page.getByRole('button', { name: nome }).click();
  await page.getByRole('menuitem', { name: 'Sair' }).click();
  await expect(page.locator('h1')).toHaveText('Entrar');
}

const ficha = (page: Page) => page.locator('.ficha-painel');

test('gerência: clicar no cliente abre a ficha com resumo e edição rápida por campo', async ({ page }) => {
  await entrarComo(page, /Rafael Monteiro/);
  await page.goto('/pessoas/clientes');
  await page.locator('.data-row', { hasText: 'ADM DO BRASIL LTDA' }).first().click();
  await expect(ficha(page).getByRole('heading', { name: 'ADM DO BRASIL LTDA' })).toBeVisible();
  await expect(ficha(page).getByText('Unidades vinculadas')).toBeVisible();

  // Campo inválido não salva.
  await ficha(page).getByRole('button', { name: 'Editar E-mail fiscal' }).click();
  await page.locator('#ficha-email').fill('sem-arroba');
  await page.keyboard.press('Enter');
  await expect(ficha(page).getByRole('alert')).toHaveText('E-mail inválido.');
  await page.keyboard.press('Escape');
  await expect(page.locator('#ficha-email')).toHaveCount(0);
  await expect(ficha(page)).toBeVisible();

  // Edição rápida: Enter salva e a lista atualiza na hora.
  await ficha(page).getByRole('button', { name: 'Editar Telefone' }).click();
  await page.locator('#ficha-telefone').fill('(65) 3333-4444');
  await page.keyboard.press('Enter');
  await expect(ficha(page).locator('[data-campo="telefone"]')).toContainText('(65) 3333-4444');
  await page.keyboard.press('Escape');
  await expect(ficha(page)).toHaveCount(0);
  await expect(page.locator('.data-row', { hasText: 'ADM DO BRASIL LTDA' }).first()).toContainText('(65) 3333-4444');
});

test('gerência: lápis da tabela abre a ficha inteira em edição e valida antes de salvar', async ({ page }) => {
  await entrarComo(page, /Rafael Monteiro/);
  await page.goto('/financeiro/fornecedores');
  await page.locator('.edit-action').first().click();
  await expect(page.locator('#ficha-nome')).toBeVisible();
  await page.locator('#ficha-cnpj').fill('11.111.111/1111-11');
  await ficha(page).getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(ficha(page).getByRole('alert')).toContainText('CNPJ inválido');
  await page.keyboard.press('Escape');
  // Esc cancela a edição sem fechar a ficha nem salvar.
  await expect(ficha(page)).toBeVisible();
  await expect(page.locator('#ficha-nome')).toHaveCount(0);
  await ficha(page).getByRole('button', { name: 'Editar ficha' }).click();
  await page.locator('#ficha-nome').fill('FORNECEDOR RENOMEADO LTDA');
  await ficha(page).getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(ficha(page).getByRole('heading', { name: 'FORNECEDOR RENOMEADO LTDA' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(ficha(page)).toHaveCount(0);
  await expect(page.locator('.data-row', { hasText: 'FORNECEDOR RENOMEADO LTDA' })).toBeVisible();
});

test('funcionário: ficha de cliente só consulta; ficha de produtor edita', async ({ page }) => {
  await entrarComo(page, /Bruno Carvalho/);
  await page.goto('/pessoas/clientes');
  await page.locator('.data-row').first().click();
  await expect(ficha(page).getByTestId('ficha-somente-leitura')).toBeVisible();
  await expect(ficha(page).locator('.ficha-lapis')).toHaveCount(0);
  await expect(ficha(page).getByRole('button', { name: 'Editar ficha' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  await page.goto('/pessoas/produtores');
  // O clique na linha seleciona o produtor; a ficha abre pelo ícone.
  await page.getByRole('button', { name: /Abrir ficha do registro 1/ }).click();
  await expect(ficha(page).locator('.ficha-lapis').first()).toBeVisible();
  await ficha(page).getByRole('button', { name: 'Editar Cidade' }).click();
  await page.locator('#ficha-cidade').fill('LUCAS DO RIO VERDE');
  await ficha(page).getByRole('button', { name: 'Salvar Cidade' }).click();
  await expect(ficha(page).locator('[data-campo="cidade"]')).toContainText('LUCAS DO RIO VERDE');
});

test('gerência altera as permissões e o funcionário passa a editar clientes e ver fornecedores', async ({ page }) => {
  await entrarComo(page, /Rafael Monteiro/);
  await page.goto('/configuracoes/usuarios');
  const editor = page.locator('.perm-editor');
  await expect(editor.getByRole('tab', { name: 'Funcionário' })).toHaveAttribute('aria-selected', 'true');
  await editor.locator('[data-entidade="clients"]').getByText('Edita', { exact: true }).click();
  // Liberar a tela já libera os dados dela.
  await editor.locator('[data-tela="suppliers"]').getByText('Consulta', { exact: true }).click();
  await expect(editor.getByRole('status')).toContainText('Fornecedores');
  await expect(editor.getByText('Alterações não salvas')).toBeVisible();
  await editor.getByRole('button', { name: 'Salvar permissões' }).click();
  await expect(editor.getByText('Tudo salvo')).toBeVisible();
  await sair(page, /Conta de Rafael/);

  await entrarComo(page, /Bruno Carvalho/);
  await expect(page.locator('.desktop-sidebar nav').getByRole('link', { name: 'Financeiro', exact: true })).toHaveCount(1);
  await page.goto('/financeiro/fornecedores');
  await expect(page.locator('main h1')).not.toHaveText('Acesso restrito');
  await page.goto('/pessoas/clientes');
  await page.locator('.data-row').first().click();
  await expect(ficha(page).getByRole('button', { name: 'Editar ficha' })).toBeVisible();
  await ficha(page).getByRole('button', { name: 'Editar Cidade' }).click();
  await page.locator('#ficha-cidade').fill('RONDONOPOLIS');
  await page.keyboard.press('Enter');
  await expect(ficha(page).locator('[data-campo="cidade"]')).toContainText('RONDONOPOLIS');
  await page.keyboard.press('Escape');
  await sair(page, /Conta de Bruno/);

  // Restaurar padrão devolve o funcionário à consulta.
  await entrarComo(page, /Rafael Monteiro/);
  await page.goto('/configuracoes/usuarios');
  await page.locator('.perm-editor').getByRole('button', { name: 'Restaurar padrão' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Restaurar' }).click();
  await expect(page.locator('.perm-editor [data-entidade="clients"] .is-ativo')).toHaveText('Consulta');
});
