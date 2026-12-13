import { test, expect, type Page } from '@playwright/test';
import { allRoutes } from '../src/config/navigation';
import {
  PERFIS, nivelTela, pertenceAoCliente, podeAcrescentarEntidade, podeEscreverEntidade, podeLerEntidade,
  podeVerRelatorio,
} from '../src/config/access';
import { LOCAIS_MAPA } from '../src/data/gestao-data';

/* ---------------------- regras (sem navegador) ---------------------- */

test('gerência acessa e edita todas as telas', () => {
  for (const page of allRoutes) expect(nivelTela('gerencia', page.id)).toBe('editar');
});

test('funcionário não vê financeiro sensível, equipe, gestão nem usuários', () => {
  for (const id of ['cockpit', 'dashboards', 'goals', 'finance-overview', 'bank-accounts', 'expense-cards',
    'expense-categories', 'suppliers', 'banks', 'employees', 'roles', 'performance', 'users', 'activity',
    'workspace', 'components', 'document-rules', 'asset-catalog'] as const) {
    expect(nivelTela('funcionario', id), id).toBeNull();
  }
  expect(nivelTela('funcionario', 'producers')).toBe('editar');
  expect(nivelTela('funcionario', 'products')).toBe('ver');
});

test('cliente só vê embarques, serviços, relatórios e preferências pessoais', () => {
  const visiveis = allRoutes.filter((page) => nivelTela('cliente', page.id) !== null).map((page) => page.id).sort();
  expect(visiveis).toEqual(['appearance', 'assistant', 'help', 'home', 'notification-settings', 'notifications', 'reports', 'services', 'shipments'].sort());
  expect(podeVerRelatorio('cliente', 'locais-embarque')).toBe(true);
  expect(podeVerRelatorio('cliente', 'contas-bancarias')).toBe(false);
});

test('regras de dados no banco por perfil', () => {
  expect(podeLerEntidade('funcionario', 'bank_accounts')).toBe(false);
  expect(podeLerEntidade('funcionario', 'employees')).toBe(false);
  expect(podeLerEntidade('cliente', 'clients')).toBe(false);
  expect(podeEscreverEntidade('funcionario', 'producers')).toBe(true);
  expect(podeEscreverEntidade('funcionario', 'clients')).toBe(false);
  expect(podeEscreverEntidade('cliente', 'services')).toBe(false);
  // Auditoria: todos acrescentam, ninguém (nem a gerência) altera pelo sync.
  for (const perfil of PERFIS) {
    expect(podeAcrescentarEntidade(perfil, 'activity_log')).toBe(true);
    expect(podeEscreverEntidade(perfil, 'activity_log')).toBe(perfil === 'gerencia');
    expect(podeLerEntidade(perfil, 'theme')).toBe(false);
  }
});

test('escopo do cliente casa por palavra inteira', () => {
  expect(pertenceAoCliente('BRF S.A.', 'BRF')).toBe(true);
  expect(pertenceAoCliente('INPASA AGROINDUSTRIAL S/A - SIDROLANDIA', 'inpasa')).toBe(true);
  expect(pertenceAoCliente('ADM DO BRASIL', 'AD')).toBe(false);
  expect(pertenceAoCliente('BRF S.A.', '')).toBe(false);
  expect(LOCAIS_MAPA.filter((l) => pertenceAoCliente(l.cliente, 'INPASA')).length).toBeGreaterThan(0);
});

/* ------------------------- interface (demo) ------------------------- */

async function entrarComo(page: Page, nome: RegExp) {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('Entrar');
  await page.getByRole('button', { name: nome }).click();
  await expect(page.locator('main h1')).toHaveText('Início');
}

test('sem login, qualquer endereço mostra a tela de entrada', async ({ page }) => {
  await page.goto('/financeiro/contas-bancarias');
  await expect(page.locator('h1')).toHaveText('Entrar');
  await expect(page.getByText('Saldos, agências')).toHaveCount(0);
});

test('senha errada é recusada', async ({ page }) => {
  await page.goto('/');
  await page.fill('#login-email', 'gerencia@itsagro.com.br');
  await page.fill('#login-senha', 'errada123');
  await page.getByRole('button', { name: /^Entrar/ }).click();
  await expect(page.getByRole('alert')).toContainText('E-mail ou senha incorretos');
});

test('funcionário: menu reduzido, tela bloqueada e catálogo somente leitura', async ({ page }) => {
  await entrarComo(page, /Bruno Carvalho/);
  const nav = page.locator('.desktop-sidebar nav');
  await expect(nav.getByRole('link', { name: 'Gestão', exact: true })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: 'Operações', exact: true })).toHaveCount(1);
  await page.goto('/financeiro/contas-bancarias');
  await expect(page.locator('main h1')).toHaveText('Acesso restrito');
  await page.goto('/operacoes/produtos');
  await expect(page.getByText('Somente leitura')).toBeVisible();
  await expect(page.getByRole('button', { name: /Novo produto/ })).toHaveCount(0);
  await page.goto('/pessoas/produtores');
  await expect(page.getByRole('button', { name: /Novo produtor/ })).toBeVisible();
});

test('cliente vê só as próprias ordens de serviço e sai limpando os dados', async ({ page }) => {
  await entrarComo(page, /Marcos Lima/);
  await page.goto('/operacoes');
  await expect(page.locator('main h1')).toHaveText('Mapa de embarques');
  const esperado = LOCAIS_MAPA.filter((l) => pertenceAoCliente(l.cliente, 'BRF')).length;
  await expect(page.locator('.mapa-kpi').nth(1)).toContainText(String(esperado));
  await page.goto('/gestao');
  await expect(page.locator('main h1')).toHaveText('Acesso restrito');
  await page.getByRole('button', { name: /Conta de Marcos/ }).click();
  await page.getByRole('menuitem', { name: 'Sair' }).click();
  await expect(page.locator('h1')).toHaveText('Entrar');
  const restante = await page.evaluate(() => Object.keys(localStorage).filter((k) =>
    k.startsWith('agrosphere.') && !k.startsWith('agrosphere.demo') && !['agrosphere.theme', 'agrosphere.preferences', 'agrosphere.onboarding'].includes(k)));
  expect(restante).toEqual([]);
});

test('gerência cria usuário com senha provisória e e-mail duplicado é recusado', async ({ page }) => {
  await entrarComo(page, /Rafael Monteiro/);
  await page.goto('/configuracoes/usuarios');
  await page.getByRole('button', { name: 'Novo usuário' }).click();
  await page.fill('#usuario-nome', 'Usuario Duplicado');
  await page.fill('#usuario-email', 'bruno.carvalho@itsagro.com.br');
  await page.getByRole('button', { name: 'Criar usuário' }).click();
  await expect(page.getByRole('alert')).toContainText('já tem um usuário');
  await page.fill('#usuario-email', 'novo.func@itsagro.com.br');
  await page.getByRole('button', { name: 'Criar usuário' }).click();
  await expect(page.locator('.temp-password code')).toHaveText(/^[A-Za-z0-9]{10,}$/);
});

/* ------------------------- assistente (WhatsApp) ------------------------- */

import { responder, extenso } from '../src/services/assistente';
import { INITIAL_CONTAS_BANCARIAS } from '../src/data/administracao-data';

function contexto(perfil: 'gerencia' | 'funcionario' | 'cliente', empresa: string | null = null) {
  return {
    nome: 'Teste', perfil, empresa, contas: INITIAL_CONTAS_BANCARIAS, cartoes: [], metas: [], produtores: [], transportadoras: [],
    locais: [], clientes: [], ordens: LOCAIS_MAPA, producao: { realizado: 10, meta: 100, percentual: 10 },
  };
}

test('assistente respeita o perfil: saldo só para a gerência', () => {
  expect(responder('quanto temos de saldo hoje?', contexto('gerencia')).permitido).toBe(true);
  for (const perfil of ['funcionario', 'cliente'] as const) {
    const r = responder('quanto temos de saldo hoje?', contexto(perfil, 'BRF'));
    expect(r.permitido).toBe(false);
    expect(r.texto).not.toMatch(/R\$/);
    expect(r.fala).not.toMatch(/reais/);
  }
});

test('assistente nunca mostra ao cliente O.S. de outra empresa', () => {
  const r = responder('e as cargas da Bunge?', contexto('cliente', 'BRF'));
  expect(r.texto).not.toMatch(/BUNGE/);
  expect(r.consulta).toContain('forçado pelo perfil');
});

test('assistente entende estado e situação no pedido falado', () => {
  const r = responder('quais OS estão sem check-in em Mato Grosso?', contexto('funcionario'));
  expect(r.consulta).toBe('ordens_servico(status: "Sem check-in", uf: "MT")');
  expect(extenso(1532)).toBe('mil, quinhentos e trinta e dois');
  expect(extenso(2000, true)).toBe('duas mil');
});
