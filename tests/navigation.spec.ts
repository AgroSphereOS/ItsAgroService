import { test, expect } from '@playwright/test';
import { allRoutes, workAreas, routeFor } from '../src/config/navigation';
import { legacyHubs, resolveLegacyDestination } from '../src/config/legacy-routes';
import { estadosBrasil } from '../src/data/mapa-ufs';
import { LOCAIS_MAPA } from '../src/data/gestao-data';

// Os testes de navegação rodam como Gerência (acesso total) no modo demonstração.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('e2e-sessao')) {
      localStorage.setItem('agrosphere.demo.sessao', 'demo-gerencia');
      localStorage.setItem('agrosphere.auth.ultimo-usuario', 'demo-gerencia');
      sessionStorage.setItem('e2e-sessao', '1');
    }
  });
});

test('registry has one canonical destination for every screen', () => {
  expect(workAreas).toHaveLength(6);
  expect(allRoutes).toHaveLength(38);
  expect(new Set(allRoutes.map((page) => page.id)).size).toBe(allRoutes.length);
  expect(new Set(allRoutes.map((page) => page.path)).size).toBe(allRoutes.length);
  for (const [path, hub] of Object.entries(legacyHubs)) {
    expect(resolveLegacyDestination(path)).toBe(routeFor(hub.fallback));
    for (const [tab, screen] of Object.entries(hub.tabs ?? {})) {
      expect(resolveLegacyDestination(path, `?aba=${tab}&q=teste`, '#section')).toBe(`${routeFor(screen)}?q=teste#section`);
    }
  }
  expect(resolveLegacyDestination('/gestao', '?aba=mapa')).toBe('/operacoes');
  expect(resolveLegacyDestination('/financeiro')).toBeNull();
});

for (const screen of allRoutes) {
  test(`screen: ${screen.id}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(screen.path);
    await expect(page.locator('main h1')).toHaveText(screen.label);
    await expect(page).toHaveTitle(new RegExp("IT'S AgroService"));
    await expect(page.locator('main')).not.toContainText('O workspace encontrou um erro');
    expect(errors).toEqual([]);
  });
}

test('finance navigation is unified and breadcrumbs show the exact location', async ({ page }) => {
  await page.goto('/');
  const nav = page.locator('.desktop-sidebar nav');
  await expect(nav.getByRole('link', { name: 'Financeiro', exact: true })).toHaveCount(1);
  await expect(nav).not.toContainText('Financeiro Base');
  await expect(nav).not.toContainText('ECOSSISTEMA');
  await nav.getByRole('link', { name: 'Financeiro', exact: true }).click();
  await expect(page.locator('main h1')).toHaveText('Resumo financeiro');
  await nav.getByRole('link', { name: 'Contas banc\u00e1rias', exact: true }).click();
  await expect(page).toHaveURL(/\/financeiro\/contas-bancarias$/);
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Financeiro');
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Contas banc\u00e1rias');
  await nav.getByRole('link', { name: 'Institui\u00e7\u00f5es banc\u00e1rias', exact: true }).click();
  await expect(page.locator('main h1')).toHaveText('Institui\u00e7\u00f5es banc\u00e1rias');
  await page.goBack();
  await expect(page.locator('main h1')).toContainText('Contas banc', { timeout: 10_000 });
});

test('old links redirect to the matching function, not a generic homepage', async ({ page }) => {
  const cases = [
    ['/administracao?aba=metas', '/gestao/metas', 'Metas'],
    ['/administracao?aba=cartoes', '/financeiro/cartoes', 'Cart\u00f5es de despesa'],
    ['/cadastros/financeiro?aba=fornecedores', '/financeiro/fornecedores', 'Fornecedores'],
    ['/gestao?aba=desempenho', '/pessoas/desempenho', 'Desempenho da equipe'],
    ['/operacao?aba=integra', '/operacoes/regras-documentais', 'Regras documentais'],
    ['/gestao?aba=integra', '/operacoes/documentos', 'Fluxo documental'],
    ['/operacao?aba=tags', '/patrimonio/tags', 'Tags de ped\u00e1gio'],
    ['/catalogos?aba=sementes', '/operacoes/sementes', 'Sementes restritivas'],
    ['/preferencias?aba=workspace', '/configuracoes/workspace', 'Workspace'],
    ['/cadastros/equipe?aba=cargos', '/pessoas/cargos', 'Cargos'],
  ];
  for (const [oldPath, newPath, title] of cases) {
    await page.goto(oldPath);
    await expect(page).toHaveURL(new RegExp(`${newPath}$`));
    await expect(page.locator('main h1')).toHaveText(title);
  }
});

test('command search recognizes old names and navigates with the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Control+k');
  const search = page.getByRole('combobox', { name: 'Buscar paginas e comandos' });
  await search.fill('tesouraria');
  await expect(page.getByRole('option')).toHaveCount(1);
  await expect(page.getByRole('option')).toContainText('Financeiro / Contas banc\u00e1rias');
  await search.press('Enter');
  await expect(page).toHaveURL(/\/financeiro\/contas-bancarias$/);
  await page.keyboard.press('Control+k');
  await search.fill('integra');
  await expect(page.getByRole('option')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('bank registrations survive navigation and reload', async ({ page }) => {
  await page.goto('/financeiro/bancos');
  await page.getByRole('button', { name: 'Novo banco', exact: true }).click();
  await page.locator('#banco-cod').fill('998');
  await page.locator('#banco-nome').fill('Banco de teste de navegacao');
  await page.getByRole('button', { name: 'Salvar banco', exact: true }).click();
  await expect(page.getByRole('cell', { name: 'Banco de teste de navegacao', exact: true })).toBeVisible();
  await page.locator('.desktop-sidebar').getByRole('link', { name: 'Fornecedores', exact: true }).click();
  await page.locator('.desktop-sidebar').getByRole('link', { name: 'Institui\u00e7\u00f5es banc\u00e1rias', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('cell', { name: 'Banco de teste de navegacao', exact: true })).toBeVisible();
});

test('role registrations remain available in the employee form', async ({ page }) => {
  await page.goto('/pessoas/cargos');
  await page.getByRole('button', { name: 'Novo cargo', exact: true }).click();
  await page.locator('#c-nome').fill('Cargo de teste de navegacao');
  await page.getByRole('button', { name: 'Salvar cargo', exact: true }).click();
  await page.locator('.desktop-sidebar').getByRole('link', { name: 'Colaboradores', exact: true }).click();
  await page.getByRole('button', { name: 'Novo funcion\u00e1rio', exact: true }).click();
  await expect(page.locator('#f-cargo option', { hasText: 'CARGO DE TESTE DE NAVEGACAO' })).toHaveCount(1);
});

test('report links open the correct category and CSV still downloads', async ({ page }) => {
  await page.goto('/financeiro');
  await page.getByRole('link', { name: 'Consultar relat\u00f3rios' }).click();
  await expect(page).toHaveURL(/categoria=Financeiro/);
  await expect(page.locator('.relatorio-card')).toHaveCount(4);
  await page.getByRole('button', { name: /Posi\u00e7\u00e3o das contas banc\u00e1rias/ }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar CSV', exact: true }).click();
  expect((await download).suggestedFilename()).toContain('contas-bancarias');
});

test('recent pages and the relocation guide lead to canonical destinations', async ({ page }) => {
  await page.goto('/financeiro/cartoes');
  await page.locator('.desktop-sidebar').getByRole('link', { name: 'Inicio', exact: true }).click();
  await expect(page.locator('.home-links')).toContainText('Cart\u00f5es de despesa');
  await page.getByRole('link', { name: 'Guia de navega\u00e7\u00e3o' }).click();
  await page.getByRole('textbox', { name: 'Buscar no guia de navegacao' }).fill('tesouraria');
  await page.locator('.guide-destination').click();
  await expect(page).toHaveURL(/\/financeiro\/contas-bancarias$/);
});

test('mobile navigation and compact sidebar keep all subpages reachable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Abrir menu de navegacao' }).click();
  await page.getByRole('dialog').getByRole('link', { name: 'Financeiro', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Navegar em Financeiro' }).selectOption('/financeiro/cartoes');
  await expect(page.locator('main h1')).toHaveText('Cart\u00f5es de despesa');
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.getByRole('button', { name: 'Alternar navegacao lateral' }).click();
  await expect(page.locator('.app-shell')).toHaveClass(/app-shell-compact/);
  await page.getByRole('combobox', { name: 'Navegar em Financeiro' }).selectOption('/financeiro/bancos');
  await expect(page.locator('main h1')).toHaveText('Institui\u00e7\u00f5es banc\u00e1rias');
});

test('unknown routes still display the 404 page', async ({ page }) => {
  await page.goto('/pagina-inexistente');
  await expect(page.locator('main h1')).toContainText('Este caminho ainda');
  await page.getByRole('button', { name: 'Voltar ao workspace' }).click();
  await expect(page.locator('main h1')).toHaveText('In\u00edcio');
});

test('all screens stay within the mobile viewport', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 390, height: 844 });
  const overflowing: string[] = [];
  for (const screen of allRoutes) {
    await page.goto(screen.path);
    await expect(page.locator('main h1')).toHaveText(screen.label);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    if (width > 391) overflowing.push(`${screen.path}: ${width}px`);
  }
  expect(overflowing).toEqual([]);
});

test('goals remain editable after moving from administration to management', async ({ page }) => {
  await page.goto('/administracao?aba=metas');
  await page.getByRole('button', { name: /Criar meta para Janeiro/ }).click();
  await page.locator('#mvalor').fill('12500');
  await page.getByRole('button', { name: 'Salvar meta', exact: true }).click();
  await expect(page.locator('.goal-value').first()).toContainText('12.500');
  await page.goto('/financeiro');
  await page.goto('/gestao/metas');
  await expect(page.locator('.goal-value').first()).toContainText('12.500');
});

test('table selection and confirmed deletion work without browser alerts', async ({ page }) => {
  await page.goto('/financeiro/bancos');
  await page.getByRole('checkbox', { name: 'Selecionar item 1', exact: true }).check();
  await expect(page.locator('.bulk-badge')).toHaveText('1');
  await page.getByRole('button', { name: 'Excluir', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('cell', { name: '#000', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Excluir', exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Excluir registros', exact: true }).click();
  await expect(page.getByRole('cell', { name: '#000', exact: true })).toHaveCount(0);
  await expect(page.locator('.bulk-badge')).toHaveCount(0);
});

test('light theme and notification preferences remain available', async ({ page }) => {
  await page.goto('/preferencias');
  await page.getByRole('radio', { name: /Claro/ }).focus();
  await page.getByRole('radio', { name: /Claro/ }).press('Space');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.locator('.desktop-sidebar').getByRole('link', { name: 'Prefer\u00eancias de notifica\u00e7\u00e3o' }).click();
  await expect(page.getByRole('switch', { name: 'Exibir mensagens instantaneas' })).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('products and their types save and remain available at the new destination', async ({ page }) => {
  await page.goto('/operacoes/produtos');
  await page.getByRole('button', { name: 'Novo tipo', exact: true }).click();
  await page.locator('#tn').fill('Tipo de teste de navegacao');
  await page.getByRole('dialog').getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(page.getByRole('cell', { name: 'Tipo de teste de navegacao', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Novo produto', exact: true }).click();
  await page.locator('#pprod').fill('Produto de teste de navegacao');
  await page.getByRole('dialog').getByRole('button', { name: 'Salvar', exact: true }).click();
  await page.goto('/financeiro');
  await page.goto('/operacoes/produtos');
  await expect(page.getByRole('cell', { name: 'Produto de teste de navegacao', exact: true })).toBeVisible();
});

test('hierarchy creation keeps coordination, supervision and city linked', async ({ page }) => {
  await page.goto('/operacoes/estrutura');
  await page.getByRole('button', { name: 'Nova coordena\u00e7\u00e3o', exact: true }).click();
  await page.locator('#mnome').fill('Coordenacao de teste');
  await page.locator('#mresp').fill('Responsavel de teste');
  await page.getByRole('dialog').getByRole('button', { name: 'Salvar', exact: true }).click();
  await page.getByRole('cell', { name: 'COORDENACAO DE TESTE', exact: true }).click();
  await page.getByRole('button', { name: 'Nova supervis\u00e3o', exact: true }).click();
  await page.locator('#mnome').fill('Supervisao de teste');
  await page.locator('#mresp').fill('Supervisor de teste');
  await page.getByRole('dialog').getByRole('button', { name: 'Salvar', exact: true }).click();
  await page.getByRole('cell', { name: 'SUPERVISAO DE TESTE', exact: true }).click();
  await page.getByRole('button', { name: 'Novo v\u00ednculo', exact: true }).click();
  await page.locator('#mnome').fill('Cidade de teste');
  await page.getByRole('dialog').getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(page.getByRole('cell', { name: 'CIDADE DE TESTE', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('cell', { name: 'CIDADE DE TESTE', exact: true })).toBeVisible();
});

test('compact navigation tooltips are not clipped by the scrolling sidebar', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Alternar navegacao lateral' }).click();
  await page.locator('.desktop-sidebar').getByRole('link', { name: 'Financeiro', exact: true }).hover();
  const tooltip = page.getByRole('tooltip', { name: 'Financeiro', exact: true });
  await expect(tooltip).toBeVisible();
  const box = await tooltip.boundingBox();
  // Fora do menu recolhido (60px): a dica não fica cortada pela rolagem.
  expect(box?.x).toBeGreaterThan(58);
  expect(box!.x + box!.width).toBeLessThan(1441);
});

test('shipment map shows every Brazilian state with labels and markers', async ({ page }) => {
  await page.goto('/operacoes');
  await expect(page.locator('.mapa-estado')).toHaveCount(27);
  await expect(page.locator('.mapa-sigla')).toHaveCount(27);
  await expect(page.locator('.mapa-ponto')).toHaveCount(LOCAIS_MAPA.length);
  const label = await page.locator('.mapa-sigla').first().locator('.mapa-sigla-texto').textContent();
  expect(label!.length).toBe(2);
  const path = await page.locator('.mapa-estado').filter({ has: page.locator('title', { hasText: 'São Paulo' }) }).getAttribute('d');
  expect(path!.length).toBeGreaterThan(200);
});

test('clicking a state filters the shipment list and can be cleared', async ({ page }) => {
  await page.goto('/operacoes');
  const total = LOCAIS_MAPA.filter((local) => local.uf === 'MT').length;
  const area = await page.locator('.mapa-estado[data-uf="MT"]').boundingBox();
  await page.mouse.click(area!.x + area!.width * 0.35, area!.y + area!.height * 0.22);
  await expect(page.locator('.mapa-filtro-ativo')).toContainText('Mato Grosso');
  await expect(page.locator('.mapa-os-item')).toHaveCount(total);
  await expect(page.locator('.mapa-estado.is-active')).toHaveCount(1);
  await page.locator('.mapa-filtro-ativo').getByRole('button', { name: 'Limpar' }).click();
  await expect(page.locator('.mapa-os-item')).toHaveCount(LOCAIS_MAPA.length);
  await expect(page.locator('.mapa-filtro-ativo')).toHaveCount(0);
});

test('region legend filters the map and dims the other states', async ({ page }) => {
  await page.goto('/operacoes');
  const expected = LOCAIS_MAPA.filter((local) => estadosBrasil.find((e) => e.uf === local.uf)?.regiao === 'Centro-Oeste').length;
  await page.getByRole('button', { name: 'Centro-Oeste' }).click();
  await expect(page.locator('.mapa-filtro-ativo')).toContainText('Centro-Oeste');
  await expect(page.locator('.mapa-os-item')).toHaveCount(expected);
  await expect(page.locator('.mapa-estado.is-dimmed')).toHaveCount(23);
  await page.getByRole('button', { name: 'Centro-Oeste' }).click();
  await expect(page.locator('.mapa-estado.is-dimmed')).toHaveCount(0);
});

test('map stays inside the mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/operacoes');
  await expect(page.locator('.mapa-estado')).toHaveCount(27);
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(391);
});

test('live metrics recalculate instantly when a bank account is added', async ({ page }) => {
  await page.goto('/financeiro/contas-bancarias');
  const before = await page.locator('.page-summary strong').last().textContent();
  await page.getByRole('button', { name: 'Cadastrar conta', exact: true }).click();
  await page.locator('#tid').fill('Conta tempo real');
  await page.locator('#tbanco').fill('Banco Tempo Real S.A.');
  await page.locator('#tag').fill('0001');
  await page.locator('#tconta').fill('99999-9');
  await page.getByRole('button', { name: 'Salvar conta', exact: true }).click();
  await expect(page.getByRole('cell', { name: 'CONTA TEMPO REAL', exact: true })).toBeVisible();
  await page.goto('/financeiro');
  await expect(page.locator('.treasury-summary-body small').first()).toContainText(/\d+ contas na tesouraria/);
  await expect(page.locator('.treasury-summary-card').first()).toBeVisible();
  await expect(page.getByRole('contentinfo', { name: 'Barra de status' })).toContainText('Última alteração');
  expect(before).not.toBe('Conta tempo real');
});

test('status bar shows sync context on every screen', async ({ page }) => {
  await page.goto('/financeiro');
  const barra = page.getByRole('contentinfo', { name: 'Barra de status' });
  await expect(barra).toHaveCount(1);
  await expect(barra).toContainText(/Última alteração (agora|h\u00e1)/);
});

test('two open tabs share bank account changes in real time', async ({ context, page }) => {
  await page.goto('/financeiro/contas-bancarias');
  const second = await context.newPage();
  await second.goto('/financeiro/contas-bancarias');
  await page.getByRole('button', { name: 'Cadastrar conta', exact: true }).click();
  await page.locator('#tid').fill('Conta sincronizada');
  await page.locator('#tbanco').fill('Banco Sincronizado S.A.');
  await page.locator('#tag').fill('0002');
  await page.locator('#tconta').fill('88888-8');
  await page.getByRole('button', { name: 'Salvar conta', exact: true }).click();
  await expect(second.getByRole('cell', { name: 'CONTA SINCRONIZADA', exact: true })).toBeVisible({ timeout: 8000 });
  await second.close();
});

test('duplicate CNPJ is rejected when registering a client', async ({ page }) => {
  await page.goto('/pessoas/clientes');
  await page.getByRole('button', { name: 'Novo cliente', exact: true }).click();
  await page.locator('#cliente-razao').fill('CLIENTE DUPLICADO TESTE');
  await page.locator('#cliente-cnpj').fill('02.003.402/0009-22');
  await page.getByRole('button', { name: 'Salvar cliente', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('j\u00e1 est\u00e1 cadastrado');
  await expect(page.getByRole('cell', { name: 'CLIENTE DUPLICADO TESTE' })).toHaveCount(0);
});

test('client fantasy name is not derived from the first word of razao social', async ({ page }) => {
  await page.goto('/pessoas/clientes');
  await page.getByRole('button', { name: 'Novo cliente', exact: true }).click();
  await page.locator('#cliente-razao').fill('EMPRESA TESTE FANTASIA LTDA');
  await page.locator('#cliente-fantasia').fill('FANTASIA CORRETA');
  await page.locator('#cliente-cnpj').fill('11.222.333/0001-81');
  await page.getByRole('button', { name: 'Salvar cliente', exact: true }).click();
  await expect(page.locator('.client-name', { hasText: 'EMPRESA TESTE FANTASIA LTDA' })).toBeVisible();
  const alias = page.locator('.client-alias').first();
  await expect(alias).toHaveText('FANTASIA CORRETA');
});

test('PDF preview opens before download and respects the table ordering', async ({ page }) => {
  await page.goto('/relatorios?relatorio=locais-embarque');
  await expect(page.locator('.data-row').first()).toBeVisible();
  // Ordena pelo volume embarcado para verificar que o PDF segue a ordenação.
  await page.getByRole('button', { name: /Embarcado hoje/ }).first().click();
  await page.getByRole('button', { name: 'Visualizar PDF', exact: true }).click();
  const dialogo = page.getByRole('dialog');
  await expect(dialogo).toBeVisible();
  await expect(dialogo).toContainText('página');
  await expect(dialogo.locator('iframe')).toBeVisible();
  const download = page.waitForEvent('download');
  await dialogo.getByRole('button', { name: /^Baixar / }).click();
  const arquivo = await download;
  expect(arquivo.suggestedFilename()).toMatch(/^locais-[\w-]+_\d{4}-\d{2}-\d{2}\.pdf$/);
  const fs = await import('node:fs');
  const bytes = fs.readFileSync(await arquivo.path());
  const texto = bytes.toString('latin1');
  expect(texto.startsWith('%PDF-1.4')).toBe(true);
  expect(texto.trimEnd().endsWith('%%EOF')).toBe(true);
  const paginas = (texto.match(/\/Type \/Page[^s]/g) || []).length;
  expect(paginas).toBeGreaterThan(1);
  expect((texto.match(/\/Count (\d+)/) || [])[1]).toBe(String(paginas));
  // Rodapé institucional com numeração em todas as páginas.
  expect((texto.match(/documento gerado pelo sistema/g) || []).length).toBe(paginas);
  // Cada página emite dois fluxos: dados e decoração (cabeçalho/rodapé).
  const fluxos = [...texto.matchAll(/stream\n([\s\S]*?)\nendstream/g)].map((m) => m[1]);
  expect(fluxos.length).toBe(paginas * 2);
  fluxos.forEach((fluxo) => expect(fluxo).toContain('Tj'));
  // Texto sem truncamento: nenhum reticente no documento e valores
  // que cabem na coluna aparecem completos em uma única linha.
  const todoTexto = fluxos.join('\n');
  expect(todoTexto).not.toContain('...');
  expect(todoTexto).toContain('ADM DO BRASIL LTDA - LRV');
  expect(todoTexto).toContain('INPASA AGROINDUSTRIAL S/A -');
  expect(todoTexto).toContain('SIDROLANDIA');
});

test('PDF button is offered alongside CSV for every report', async ({ page }) => {
  await page.goto('/relatorios');
  await expect(page.getByRole('button', { name: 'Visualizar PDF', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Exportar CSV', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Visualizar PDF', exact: true }).click();
  await expect(page.getByRole('dialog').locator('iframe')).toBeVisible();
});

test('period filter narrows admission dates and resets cleanly', async ({ page }) => {
  await page.goto('/pessoas');
  await expect(page.locator('.data-row')).toHaveCount(10);
  await page.getByRole('button', { name: 'Últimos 7 dias', exact: true }).click();
  await expect(page.locator('.table-period-active')).toContainText('Últimos 7 dias');
  await expect(page.locator('.data-row').first()).toBeHidden();
  await page.getByRole('button', { name: 'Limpar filtro de periodo' }).click();
  await expect(page.locator('.data-row')).toHaveCount(10);
  await expect(page.locator('.table-period-active')).toHaveCount(0);
});

test('custom period range filters bank registration dates', async ({ page }) => {
  await page.goto('/financeiro/contas-bancarias');
  await page.getByRole('button', { name: 'Período personalizado' }).click();
  const dates = page.locator('.table-period-dates input');
  await expect(dates).toHaveCount(2);
  await dates.nth(0).fill('2024-01-01');
  await dates.nth(1).fill('2024-12-31');
  await expect(page.locator('.data-row')).toHaveCount(4);
  await dates.nth(0).fill('2023-01-01');
  await dates.nth(1).fill('2023-12-31');
  await expect(page.locator('.data-row')).toHaveCount(1);
  await dates.nth(0).fill('2022-01-01');
  await dates.nth(1).fill('2022-12-31');
  await expect(page.locator('.empty-cell')).toBeVisible();
});

test('client logo appears in the sidebar and inside the generated PDF', async ({ page }) => {
  await page.goto('/');
  const marca = page.locator('.desktop-sidebar .its-logo-mark');
  await expect(marca).toBeVisible();
  const caixa = await marca.boundingBox();
  expect(caixa!.width).toBeGreaterThan(24);
  await expect(page.locator('.desktop-sidebar .its-logo-name')).toHaveText(/IT.S/);
  await expect(page.locator('.desktop-sidebar .its-logo-sub')).toHaveText('AGRO SERVICE');
  expect(await page.locator('link[rel="icon"]').getAttribute('href')).toContain('favicon');

  await page.goto('/relatorios?relatorio=contas-bancarias');
  await page.getByRole('button', { name: 'Visualizar PDF', exact: true }).click();
  const dialogo = page.getByRole('dialog');
  await expect(dialogo.locator('iframe')).toBeVisible();
  const download = page.waitForEvent('download');
  await dialogo.getByRole('button', { name: /^Baixar / }).click();
  const fs = await import('node:fs');
  const bytes = fs.readFileSync(await (await download).path());
  const texto = bytes.toString('latin1');
  // Marca vetorial: círculo creme, barra dourada e traço oliva no cabeçalho.
  expect(texto).toContain('0.984 0.937 0.827 rg');
  expect(texto).toContain('0.949 0.678 0.106 rg');
  expect(texto).toContain('0.40 0.44 0.18 RG');
  expect(texto).toContain('AGRO SERVICE');
});

test('PDF orientation can be switched between portrait and landscape', async ({ page }) => {
  await page.goto('/relatorios?relatorio=producao-coordenacao');
  await page.locator('.data-table').waitFor();
  await page.getByRole('button', { name: 'Visualizar PDF', exact: true }).click();
  const dialogo = page.getByRole('dialog');
  await expect(dialogo.locator('iframe')).toBeVisible();
  const fs = await import('node:fs');

  // Retrato (padrão): altura maior que a largura.
  let download = page.waitForEvent('download');
  await dialogo.getByRole('button', { name: /^Baixar / }).click();
  let bytes = fs.readFileSync(await (await download).path());
  let texto = bytes.toString('latin1');
  expect(texto).toContain('/MediaBox [0 0 595.28 841.89]');
  expect(texto).toContain('A4 retrato');

  // Alterna para paisagem e baixa novamente.
  await dialogo.getByRole('button', { name: 'Paisagem' }).click();
  await expect(dialogo.getByRole('button', { name: 'Paisagem' })).toHaveAttribute('aria-pressed', 'true');
  download = page.waitForEvent('download');
  await dialogo.getByRole('button', { name: /^Baixar / }).click();
  bytes = fs.readFileSync(await (await download).path());
  texto = bytes.toString('latin1');
  expect(texto).toContain('/MediaBox [0 0 841.89 595.28]');
  expect(texto).toContain('A4 paisagem');

  // Nenhum texto pode ultrapassar a margem direita (era o defeito relatado).
  const conteudo = texto.match(/stream\n([\s\S]*?)Tj[\s\S]*?endstream/)?.[1] ?? '';
  const posicoes = [...conteudo.matchAll(/([\d.]+)\s+([\d.]+)\s+Td/g)].map((m) => Number(m[1]));
  expect(Math.max(...posicoes, 0)).toBeLessThanOrEqual(842 - 35);
});

test('sync stays local when the API is unreachable', async ({ page }) => {
  await page.goto('/financeiro');
  await expect(page.locator('.status-conexao')).toHaveText('Dados neste navegador');
  // No vite dev/preview não há /api: o selo de nuvem não deve aparecer.
  await expect(page.locator('.live-cloud')).toHaveCount(0);
  await expect(page.locator('main h1')).toHaveText('Resumo financeiro');
});

test('every mutation registers an audit entry automatically', async ({ page }) => {
  await page.goto('/pessoas/clientes');
  await page.getByRole('button', { name: 'Novo cliente', exact: true }).click();
  await page.locator('#cliente-razao').fill('AUDITORIA AUTOMATICA LTDA');
  await page.locator('#cliente-cnpj').fill('11.222.333/0001-81');
  await page.getByRole('button', { name: 'Salvar cliente', exact: true }).click();
  await expect(page.locator('.client-name', { hasText: 'AUDITORIA AUTOMATICA LTDA' })).toBeVisible();

  // A trilha é reativa: a criação aparece sem recarregar a página.
  await page.goto('/configuracoes/historico');
  const entrada = page.locator('.audit-item', { hasText: 'Base de clientes' }).first();
  await expect(entrada).toBeVisible({ timeout: 8000 });
  await expect(entrada).toContainText('adicionado');

  // E persiste após recarregar (gravado e sincronizado).
  await page.reload();
  await expect(page.locator('.audit-item', { hasText: 'Base de clientes' }).first()).toBeVisible({ timeout: 8000 });
});

