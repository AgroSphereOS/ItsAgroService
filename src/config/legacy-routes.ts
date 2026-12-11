import { routeFor } from './navigation';
import type { ScreenId } from '../types/platform';

interface LegacyHub { fallback: ScreenId; tabs?: Record<string, ScreenId> }
export const legacyHubs: Record<string, LegacyHub> = {
  '/administracao': { fallback: 'bank-accounts', tabs: { tesouraria: 'bank-accounts', cartoes: 'expense-cards', 'contas-a-pagar': 'expense-categories', metas: 'goals', historico: 'activity' } },
  '/cadastros/financeiro': { fallback: 'banks', tabs: { bancos: 'banks', fornecedores: 'suppliers', caixa: 'petty-cash' } },
  '/cadastros/usuarios': { fallback: 'users' },
  '/cadastros/clientes': { fallback: 'clients' },
  '/cadastros/equipe': { fallback: 'employees', tabs: { funcionarios: 'employees', cargos: 'roles' } },
  '/cadastros/ativos': { fallback: 'asset-catalog' },
  '/operacao': { fallback: 'structure', tabs: { malha: 'structure', locais: 'locations', integra: 'document-rules', produtores: 'producers', produtos: 'products', transportadoras: 'carriers', auditorias: 'inspection-results', sementes: 'seeds', servicos: 'services', tags: 'toll-tags' } },
  '/catalogos': { fallback: 'services', tabs: { servicos: 'services', produtos: 'products', sementes: 'seeds', auditorias: 'inspection-results', tags: 'toll-tags' } },
  '/preferencias': { fallback: 'appearance', tabs: { aparencia: 'appearance', appearance: 'appearance', workspace: 'workspace', notificacoes: 'notification-settings', notifications: 'notification-settings' } },
  '/componentes': { fallback: 'components' },
};
const oldGestaoTabs: Record<string, ScreenId> = { cockpit: 'cockpit', dashboards: 'dashboards', desempenho: 'performance', mapa: 'shipments', integra: 'document-flow', metas: 'goals' };

export function resolveLegacyDestination(pathname: string, search = '', hash = ''): string | null {
  const path = pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search);
  const tab = params.get('aba') ?? params.get('tab') ?? '';
  const hub = legacyHubs[path];
  let screen: ScreenId | undefined;
  if (hub) screen = hub.tabs?.[tab] ?? hub.fallback;
  if (path === '/gestao' && params.has('aba')) screen = oldGestaoTabs[tab] ?? 'cockpit';
  if (!screen) return path !== pathname ? `${path}${search}${hash}` : null;
  params.delete('aba');
  params.delete('tab');
  const query = params.toString();
  const destination = `${routeFor(screen)}${query ? `?${query}` : ''}${hash}`;
  return destination === `${pathname}${search}${hash}` ? null : destination;
}

export const relocationGuide: { before: string; screen: ScreenId; detail: string }[] = [
  { before: 'Financeiro Base / Bancos', screen: 'banks', detail: 'Institui\u00e7\u00f5es e c\u00f3digos banc\u00e1rios.' },
  { before: 'Administra\u00e7\u00e3o / Tesouraria', screen: 'bank-accounts', detail: 'As contas da empresa e seus saldos.' },
  { before: 'Administra\u00e7\u00e3o / Cart\u00f5es', screen: 'expense-cards', detail: 'Cart\u00f5es corporativos e limites.' },
  { before: 'Administra\u00e7\u00e3o / Contas a Pagar', screen: 'expense-categories', detail: 'Rubricas e comprovantes, sem confundir com lan\u00e7amentos.' },
  { before: 'Financeiro Base / Caixa', screen: 'petty-cash', detail: 'Documentos, tipos e limites das despesas em campo.' },
  { before: 'Financeiro Base / Fornecedores', screen: 'suppliers', detail: 'Fornecedores e categorias no mesmo cadastro.' },
  { before: 'Administra\u00e7\u00e3o / Metas', screen: 'goals', detail: 'Planejamento junto dos indicadores de gest\u00e3o.' },
  { before: 'Gest\u00e3o / Desempenho de Equipe', screen: 'performance', detail: 'Os indicadores de pessoas junto da equipe.' },
  { before: 'Gest\u00e3o / Mapa de Embarque', screen: 'shipments', detail: 'O acompanhamento dos embarques em Opera\u00e7\u00f5es.' },
  { before: 'Gest\u00e3o / Integra', screen: 'document-flow', detail: 'Acompanhamento das cargas e do fluxo documental.' },
  { before: 'Opera\u00e7\u00e3o / M\u00f3dulo Integra', screen: 'document-rules', detail: 'Configura\u00e7\u00f5es de arquivos e pend\u00eancias, sem duplicar o acompanhamento.' },
  { before: 'Cadastros / Equipe e Cargos', screen: 'employees', detail: 'Colaboradores e cargos com acessos pr\u00f3prios na mesma \u00e1rea.' },
  { before: 'Cadastros / Clientes', screen: 'clients', detail: 'Todos os n\u00edveis de cliente continuam em uma lista.' },
  { before: 'Opera\u00e7\u00e3o / Produtores', screen: 'producers', detail: 'Parceiros de origem da safra.' },
  { before: 'Opera\u00e7\u00e3o / Transportadoras', screen: 'carriers', detail: 'Parceiros de transporte.' },
  { before: 'Cadastros / Ativos', screen: 'asset-catalog', detail: 'Categorias e fabricantes em Patrim\u00f4nio.' },
  { before: 'Opera\u00e7\u00e3o / Tags de Ped\u00e1gio', screen: 'toll-tags', detail: 'Identificadores da frota junto do patrim\u00f4nio.' },
  { before: 'Cadastros / Usu\u00e1rios', screen: 'users', detail: 'Usu\u00e1rios do sistema, separados dos colaboradores.' },
  { before: 'Administra\u00e7\u00e3o / Hist\u00f3rico', screen: 'activity', detail: 'Atividades do sistema, separadas dos resultados de inspe\u00e7\u00e3o.' },
];