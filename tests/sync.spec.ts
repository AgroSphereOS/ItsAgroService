import { test, expect } from '@playwright/test';

/**
 * Sincronização com o banco: roda no servidor de testes em modo `servidor`
 * (porta 5174), com /api simulada. A sessão de Gerência vem de /api/auth/me.
 */
test.use({ baseURL: 'http://127.0.0.1:5174' });

test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/me', (rota) => rota.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ ok: true, user: { id: 'g-teste', email: 'gerencia@teste.com', nome: 'Gerente Teste', perfil: 'gerencia', empresa: null, trocarSenha: false } }),
  }));
});

test('shows cloud status when the API responds', async ({ page }) => {
  await page.route('**/api/health', (rota) => rota.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ ok: true, time: new Date().toISOString(), records: 3 }),
  }));
  await page.route('**/api/sync*', (rota) => {
    const agora = new Date().toISOString();
    if (rota.request().method() === 'POST') {
      return rota.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ serverTime: agora, applied: 1, deleted: 0, skipped: [] }) });
    }
    return rota.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ serverTime: agora, rows: [] }) });
  });
  await page.goto('/financeiro');
  await expect(page.locator('.live-cloud')).toBeVisible({ timeout: 15000 });
  await expect(page.getByText('Banco de dados conectado').first()).toBeVisible({ timeout: 15000 });
});

test('audit entries reach the API when the sync is active', async ({ page }) => {
  const sincronizados: any[] = [];
  await page.route('**/api/health', (rota) => rota.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ ok: true, time: new Date().toISOString() }),
  }));
  await page.route('**/api/sync*', async (rota) => {
    const agora = new Date().toISOString();
    if (rota.request().method() === 'POST') {
      const corpo = await rota.request().postDataJSON();
      for (const escrito of corpo?.writes ?? []) if (escrito.entity === 'activity_log') sincronizados.push(escrito);
      return rota.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ serverTime: agora, applied: 1, deleted: 0, skipped: [] }) });
    }
    return rota.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ serverTime: agora, rows: [] }) });
  });

  await page.goto('/pessoas/clientes');
  await page.getByRole('button', { name: 'Novo cliente', exact: true }).click();
  await page.locator('#cliente-razao').fill('SINCRONIZADO LTDA');
  await page.locator('#cliente-cnpj').fill('44.555.666/0001-70');
  await page.getByRole('button', { name: 'Salvar cliente', exact: true }).click();
  await expect(page.locator('.client-name', { hasText: 'SINCRONIZADO LTDA' })).toBeVisible();
  // Espera o ciclo envie a trilha contendo a criação feita neste teste.
  await expect
    .poll(
      () => sincronizados.some((l) => JSON.stringify(l.data).includes('Base de clientes')),
      { timeout: 30000 },
    )
    .toBe(true);
});

test('first connection adopts server data instead of duplicating local seeds', async ({ page }) => {
  const clienteRemoto = {
    id: 'srv-1', code: '901', razaoSocial: 'CLIENTE VINDO DO BANCO LTDA',
    nomeFantasia: 'Do Neon', nivel: 'Nacional', cnpj: '00.000.000/0000-01',
    email: 'banco@neon.test', telefone: '(00) 0000-0000', cidade: 'SORRISO', uf: 'MT', status: 'Ativo',
  };
  const agora = new Date().toISOString();
  await page.route('**/api/health*', (rota) => rota.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, time: agora }),
  }));
  await page.route('**/api/sync*', (rota) => {
    if (rota.request().method() === 'POST') {
      return rota.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ serverTime: agora, applied: 1, deleted: 0, skipped: [] }) });
    }
    return rota.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({ serverTime: agora, rows: [{ entity: 'clients', id: clienteRemoto.id, data: clienteRemoto, updatedAt: agora }] }),
    });
  });

  await page.goto('/pessoas/clientes');
  // A primeira conexão substitui as seeds locais pela verdade do servidor.
  await expect(page.locator('.client-name', { hasText: 'CLIENTE VINDO DO BANCO LTDA' })).toBeVisible({ timeout: 30000 });
  await expect(page.locator('.client-name', { hasText: 'ADM DO BRASIL LTDA' })).toHaveCount(0);
});
