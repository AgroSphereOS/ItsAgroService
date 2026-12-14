import {
  Bell, Blocks, BriefcaseBusiness, Building2, ChartNoAxesCombined, CircleHelp,
  ClipboardList, CreditCard, MessageCircle, FileChartColumn, FileCheck2, Gauge, History,
  House, Landmark, MapPin, Network, Package, Palette, Receipt, Route,
  Settings2, ShieldCheck, Sprout, Tag, Target, Truck, UserRound, Users, Wallet, Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { NavigationPage, ScreenId, WorkArea, WorkAreaId } from '../types/platform';

/** Versão do sistema, lida do package.json no build. */
export const PLATFORM_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';
export const CLIENT_NAME = "IT'S AgroService";
export const CLIENT_TAGLINE = 'Gest\u00e3o de inspe\u00e7\u00f5es e opera\u00e7\u00f5es agroindustriais';
export const DEVELOPER_NAME = "AgroSphere'OS";

function page(id: ScreenId, areaId: WorkAreaId, suffix: string, label: string, description: string, icon: LucideIcon, keywords: string[] = []): NavigationPage {
  return { id, areaId, path: `/${areaId}${suffix ? `/${suffix}` : ''}`, label, description, icon, keywords };
}

// One destination per function. Routes, search, breadcrumbs and menus share this registry.
export const workAreas: WorkArea[] = [
  {
    id: 'gestao', path: '/gestao', label: 'Gest\u00e3o', icon: ChartNoAxesCombined,
    description: 'Acompanhe resultados e planeje os pr\u00f3ximos passos.',
    sections: [{ label: 'Resultados e planejamento', pages: [
      page('cockpit', 'gestao', '', 'Painel de gest\u00e3o', 'Produ\u00e7\u00e3o, metas e distribui\u00e7\u00e3o do efetivo em uma vis\u00e3o consolidada.', Gauge, ['cockpit', 'producao', 'fte']),
      page('dashboards', 'gestao', 'indicadores', 'Indicadores', 'Escolha os indicadores que ajudam voc\u00ea a decidir.', ChartNoAxesCombined, ['dashboards', 'widgets', 'ranking', 'faturamento']),
      page('goals', 'gestao', 'metas', 'Metas', 'Planeje volumes mensais e acompanhe o total do ano.', Target, ['administracao metas', 'planejamento', 'toneladas']),
    ] }],
  },
  {
    id: 'operacoes', path: '/operacoes', label: 'Opera\u00e7\u00f5es', icon: Route,
    description: 'Organize a malha, os embarques e os padr\u00f5es de inspe\u00e7\u00e3o.',
    sections: [
      { label: 'Acompanhamento', pages: [
        page('shipments', 'operacoes', '', 'Mapa de embarques', 'Localize as ordens de servi\u00e7o e consulte a situa\u00e7\u00e3o de cada ponto.', MapPin, ['gestao mapa de embarque', 'check-in', 'os']),
        page('document-flow', 'operacoes', 'documentos', 'Fluxo documental', 'Acompanhe cargas, documentos e tempos de atendimento.', FileCheck2, ['gestao integra', 'funil', 'atendente']),
      ] },
      { label: 'Estrutura operacional', pages: [
        page('structure', 'operacoes', 'estrutura', 'Coordena\u00e7\u00f5es e supervis\u00f5es', 'Organize respons\u00e1veis e v\u00ednculos de atendimento por cidade.', Network, ['malha', 'vinculos', 'locais operacionais']),
        page('locations', 'operacoes', 'locais', 'Locais de servi\u00e7o', 'Cadastre fazendas, armaz\u00e9ns e terminais de atendimento.', Building2, ['silo', 'fazenda', 'terminal']),
      ] },
      { label: 'Cat\u00e1logos e regras', pages: [
        page('products', 'operacoes', 'produtos', 'Produtos e tipos', 'Mantenha o cat\u00e1logo de gr\u00e3os e suas classifica\u00e7\u00f5es.', Package, ['catalogos produtos', 'soja', 'milho']),
        page('services', 'operacoes', 'servicos', 'Servi\u00e7os t\u00e9cnicos', 'Defina os servi\u00e7os prestados, etapas e unidades de cobran\u00e7a.', Wrench, ['catalogos servicos', 'classificacao', 'aflatoxina']),
        page('seeds', 'operacoes', 'sementes', 'Sementes restritivas', 'Organize os itens monitorados na inspe\u00e7\u00e3o de gr\u00e3os.', Sprout, ['catalogos sementes', 'infestantes', 'contaminantes']),
        page('inspection-results', 'operacoes', 'resultados', 'Resultados de auditoria', 'Configure os tipos de resultado usados nas inspe\u00e7\u00f5es.', ShieldCheck, ['catalogos auditorias', 'qualidade', 'resultados']),
        page('document-rules', 'operacoes', 'regras-documentais', 'Regras documentais', 'Defina tipos de arquivo, remetentes e motivos de pend\u00eancia.', ClipboardList, ['modulo integra', 'tipos de arquivo', 'tipos de pendencia', 'configurar integra']),
      ] },
    ],
  },
  {
    id: 'financeiro', path: '/financeiro', label: 'Financeiro', icon: Wallet,
    description: 'Contas, despesas e cadastros financeiros no mesmo lugar.',
    sections: [
      { label: 'Acompanhamento', pages: [
        page('finance-overview', 'financeiro', '', 'Resumo financeiro', 'Consulte a posi\u00e7\u00e3o de caixa e os indicadores financeiros.', Wallet, ['financeiro base', 'ecossistema financeiro', 'fluxo de caixa']),
      ] },
      { label: 'Contas e despesas', pages: [
        page('bank-accounts', 'financeiro', 'contas-bancarias', 'Contas banc\u00e1rias', 'Saldos, ag\u00eancias e contas da tesouraria em um cadastro \u00fanico.', Landmark, ['tesouraria', 'administracao', 'saldo', 'conta']),
        page('expense-cards', 'financeiro', 'cartoes', 'Cart\u00f5es de despesa', 'Gerencie titulares, limites e situa\u00e7\u00e3o dos cart\u00f5es corporativos.', CreditCard, ['administracao cartoes', 'limite']),
        page('expense-categories', 'financeiro', 'categorias-despesa', 'Categorias de despesa', 'Organize rubricas e comprovantes de contas a pagar. N\u00e3o s\u00e3o lan\u00e7amentos financeiros.', Receipt, ['contas a pagar', 'rubricas', 'centro de custo', 'tipos de documento']),
        page('petty-cash', 'financeiro', 'caixa-operacional', 'Caixa operacional', 'Consulte os tipos de documento e os limites de despesas em campo.', Wallet, ['financeiro base caixa', 'politicas', 'tetos']),
      ] },
      { label: 'Cadastros de apoio', pages: [
        page('suppliers', 'financeiro', 'fornecedores', 'Fornecedores', 'Mantenha os fornecedores e suas categorias de fornecimento.', Truck, ['financeiro base fornecedores', 'homologacao']),
        page('banks', 'financeiro', 'bancos', 'Institui\u00e7\u00f5es banc\u00e1rias', 'Cat\u00e1logo de bancos e c\u00f3digos. As contas da empresa ficam em Contas banc\u00e1rias.', Landmark, ['financeiro base bancos', 'febraban', 'banco']),
      ] },
    ],
  },
  {
    id: 'pessoas', path: '/pessoas', label: 'Pessoas e parceiros', icon: Users,
    description: 'Encontre sua equipe, clientes e parceiros da opera\u00e7\u00e3o.',
    sections: [
      { label: 'Equipe', pages: [
        page('employees', 'pessoas', '', 'Colaboradores', 'Consulte a equipe, contratos e postos de supervis\u00e3o.', Users, ['funcionarios', 'equipe e cargos', 'admissao']),
        page('roles', 'pessoas', 'cargos', 'Cargos', 'Organize fun\u00e7\u00f5es e responsabilidades da equipe.', BriefcaseBusiness, ['matriz de cargos', 'coordenador', 'supervisor']),
        page('performance', 'pessoas', 'desempenho', 'Desempenho da equipe', 'Acompanhe regularidade, pend\u00eancias e indicadores dos colaboradores.', ChartNoAxesCombined, ['gestao desempenho', 'check-in', 'bloqueios']),
      ] },
      { label: 'Relacionamentos', pages: [
        page('clients', 'pessoas', 'clientes', 'Clientes', 'Uma base para clientes nacionais, regionais e unidades finais.', Building2, ['clientes holdings', 'cadastros clientes', 'cnpj']),
        page('producers', 'pessoas', 'produtores', 'Produtores', 'Consulte os produtores e origens da safra.', Sprout, ['operacao produtores', 'cpf', 'cnpj']),
        page('carriers', 'pessoas', 'transportadoras', 'Transportadoras', 'Centralize contatos das transportadoras parceiras.', Truck, ['operacao transportadoras', 'frete', 'contato']),
      ] },
    ],
  },
  {
    id: 'patrimonio', path: '/patrimonio', label: 'Patrim\u00f4nio', icon: Package,
    description: 'Organize categorias de equipamentos, marcas e tags.',
    sections: [{ label: 'Equipamentos e identificadores', pages: [
      page('asset-catalog', 'patrimonio', '', 'Categorias e marcas', 'Organize a classifica\u00e7\u00e3o dos equipamentos e seus fabricantes.', Wrench, ['ativos patrimonio', 'marcas', 'equipamentos', 'balancas']),
      page('toll-tags', 'patrimonio', 'tags', 'Tags de ped\u00e1gio', 'Consulte identificadores, v\u00ednculos e bloqueios das tags.', Tag, ['operacao tags', 'catalogos tags', 'pedagio', 'placa']),
    ] }],
  },
  {
    id: 'relatorios', path: '/relatorios', label: 'Relat\u00f3rios', icon: FileChartColumn,
    description: 'Consulte e exporte os dados de todas as \u00e1reas.',
    sections: [{ label: 'Consultas', pages: [
      page('reports', 'relatorios', '', 'Central de relat\u00f3rios', 'Selecione uma consulta, confira os registros e exporte para planilha.', FileChartColumn, ['csv', 'exportacao', 'planilha', 'excel']),
    ] }],
  },
];

export const settingsArea: WorkArea = {
  id: 'configuracoes', path: '/configuracoes', label: 'Configura\u00e7\u00f5es', icon: Settings2,
  description: 'Prefer\u00eancias, usu\u00e1rios e recursos da plataforma.',
  sections: [
    { label: 'Prefer\u00eancias', pages: [
      page('appearance', 'configuracoes', '', 'Apar\u00eancia', 'Ajuste tema, navega\u00e7\u00e3o e movimento.', Palette, ['preferencias', 'tema', 'escuro', 'claro']),
      page('workspace', 'configuracoes', 'workspace', 'Workspace', 'Personalize a identifica\u00e7\u00e3o do seu ambiente local.', Building2, ['preferencias workspace', 'empresa', 'nome']),
      page('notification-settings', 'configuracoes', 'notificacoes', 'Prefer\u00eancias de notifica\u00e7\u00e3o', 'Escolha como receber as mensagens da interface.', Bell, ['toasts', 'avisos']),
    ] },
    { label: 'Sistema', pages: [
      page('users', 'configuracoes', 'usuarios', 'Usu\u00e1rios e acessos', 'Crie logins, defina o perfil de cada pessoa e gere senhas provis\u00f3rias.', UserRound, ['cadastros usuarios', 'administracao usuarios', 'perfis', 'login', 'senha', 'acesso']),
      page('activity', 'configuracoes', 'historico', 'Hist\u00f3rico de atividades', 'Consulte as a\u00e7\u00f5es registradas neste navegador.', History, ['administracao historico', 'auditoria sistema', 'log']),
      page('components', 'configuracoes', 'componentes', 'Biblioteca de interface', 'Explore os componentes reutiliz\u00e1veis da plataforma.', Blocks, ['componentes', 'design system', 'modal', 'skeleton']),
    ] },
  ],
};

export const allAreas = [...workAreas, settingsArea];
export const utilityPages: NavigationPage[] = [
  { id: 'home', path: '/', label: 'In\u00edcio', description: 'Tudo no lugar. Seu trabalho em movimento.', icon: House, keywords: ['visao geral', 'home'] },
  { id: 'notifications', path: '/notificacoes', label: 'Central de notifica\u00e7\u00f5es', description: 'Avisos do sistema e da sua equipe.', icon: Bell, keywords: ['notificacoes', 'avisos'] },
  { id: 'assistant', path: '/assistente', label: 'Assistente no WhatsApp', description: 'Simulação: pergunte por texto ou áudio e veja como o assistente responderia no WhatsApp.', icon: MessageCircle, keywords: ['whatsapp', 'bot', 'audio', 'assistente', 'zap', 'mensagem'] },
  { id: 'help', path: '/ajuda', label: 'Guia de navega\u00e7\u00e3o', description: 'Encontre cada fun\u00e7\u00e3o no seu novo lugar.', icon: CircleHelp, keywords: ['ajuda', 'onde encontrar', 'organizacao', 'antes agora'] },
];
export const allRoutes: NavigationPage[] = [...utilityPages, ...allAreas.flatMap((area) => area.sections.flatMap((section) => section.pages))];

export function findPage(pathname: string) {
  return allRoutes.find((item) => item.path === (pathname.replace(/\/+$/, '') || '/'));
}
export function findArea(pathname: string) {
  const current = findPage(pathname);
  return allAreas.find((area) => area.id === current?.areaId);
}
export function routeFor(id: ScreenId): string {
  const found = allRoutes.find((item) => item.id === id);
  if (!found) throw new Error(`Unregistered screen: ${id}`);
  return found.path;
}