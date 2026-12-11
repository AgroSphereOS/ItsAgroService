/**
 * Perfis de acesso — fonte única para o site E para a API (/api).
 *
 * Este arquivo não importa nada de interface: a API o usa para decidir o que
 * cada sessão pode ler e gravar no banco, e o site o usa para montar menus,
 * rotas, busca e o modo somente leitura. Mudou aqui, muda nos dois lados.
 *
 *  - gerencia     : acesso total, inclusive financeiro, equipe e usuários.
 *  - funcionario  : rotina operacional (embarques, locais, catálogos,
 *                   produtores, transportadoras). Sem financeiro e sem dados
 *                   pessoais de colegas.
 *  - cliente      : acompanha apenas as próprias ordens de serviço no mapa,
 *                   consulta o catálogo de serviços e exporta o próprio
 *                   relatório de embarques.
 */
import type { ScreenId } from '../types/platform';

export const PERFIS = ['gerencia', 'funcionario', 'cliente'] as const;
export type Perfil = (typeof PERFIS)[number];

export function isPerfil(valor: unknown): valor is Perfil {
  return typeof valor === 'string' && (PERFIS as readonly string[]).includes(valor);
}

export const PERFIL_ROTULO: Record<Perfil, string> = {
  gerencia: 'Gerência',
  funcionario: 'Funcionário',
  cliente: 'Cliente',
};

export const PERFIL_RESUMO: Record<Perfil, string> = {
  gerencia: 'Acesso total: gestão, financeiro, equipe, cadastros, relatórios e usuários.',
  funcionario: 'Rotina operacional: embarques, locais de serviço, catálogos, produtores e transportadoras.',
  cliente: 'Acompanha as próprias ordens de serviço, consulta os serviços e exporta o próprio relatório.',
};

/** `editar` inclui criar, alterar e excluir. `ver` é somente leitura. */
export type NivelAcesso = 'editar' | 'ver';

export type MapaTelas = Partial<Record<ScreenId, NivelAcesso>>;

/** Perfis com acesso configurável. A Gerência sempre tem acesso total. */
export type PerfilRestrito = Exclude<Perfil, 'gerencia'>;
export const PERFIS_RESTRITOS: readonly PerfilRestrito[] = ['funcionario', 'cliente'];

const COMUNS: MapaTelas = {
  home: 'ver',
  notifications: 'ver',
  help: 'ver',
  // Simulação do assistente: cada perfil conversa com as próprias permissões.
  assistant: 'ver',
  // Preferências pessoais: ficam no navegador de cada pessoa.
  appearance: 'editar',
  'notification-settings': 'editar',
};

const TELAS_PADRAO: Record<PerfilRestrito, MapaTelas> = {
  funcionario: {
    ...COMUNS,
    shipments: 'ver',
    'document-flow': 'ver',
    structure: 'ver',
    locations: 'editar',
    products: 'ver',
    services: 'ver',
    seeds: 'ver',
    'inspection-results': 'ver',
    'petty-cash': 'ver',
    clients: 'ver',
    producers: 'editar',
    carriers: 'editar',
    'toll-tags': 'ver',
    reports: 'ver',
  },
  cliente: {
    ...COMUNS,
    shipments: 'ver',
    services: 'ver',
    reports: 'ver',
  },
};

/** Nível de acesso do perfil à tela, ou `null` quando a tela é bloqueada. */
export function nivelTela(perfil: Perfil, tela: ScreenId): NivelAcesso | null {
  if (perfil === 'gerencia') return 'editar';
  if (tela in COMUNS) return COMUNS[tela] ?? null;
  if ((TELAS_SO_GERENCIA as readonly string[]).includes(tela)) return null;
  return politica.telas[perfil][tela] ?? null;
}

export function podeAcessarTela(perfil: Perfil, tela: ScreenId): boolean {
  return nivelTela(perfil, tela) !== null;
}

export function podeEditarTela(perfil: Perfil, tela: ScreenId): boolean {
  return nivelTela(perfil, tela) === 'editar';
}

/* ------------------------------------------------------------------ */
/* Relatórios                                                          */
/* ------------------------------------------------------------------ */

const RELATORIOS_PADRAO: Record<PerfilRestrito, readonly string[]> = {
  funcionario: ['locais-embarque', 'locais-servico', 'tags-pedagio'],
  // As linhas do cliente são filtradas pela empresa vinculada ao usuário.
  cliente: ['locais-embarque'],
};

export function podeVerRelatorio(perfil: Perfil, relatorioId: string): boolean {
  if (perfil === 'gerencia') return true;
  return politica.relatorios[perfil].includes(relatorioId);
}

/* ------------------------------------------------------------------ */
/* Dados sincronizados com o banco (entidades de /api/sync)            */
/* ------------------------------------------------------------------ */

/**
 * Preferências de cada pessoa: nunca viajam para o banco. Antes do login,
 * tema e acessos recentes eram compartilhados por todo mundo.
 */
export const ENTIDADES_PESSOAIS = ['theme', 'recent_pages', 'onboarding_steps'] as const;

/**
 * Entidades de registro (trilha de auditoria, exportações): qualquer sessão
 * pode ACRESCENTAR linhas, mas nunca alterar ou apagar as existentes.
 */
export const ENTIDADES_SO_ACRESCIMO = ['activity_log', 'report_exports'] as const;

const LEITURA_PADRAO: Record<PerfilRestrito, readonly string[]> = {
  funcionario: [
    'clients', 'coordinations', 'supervisions', 'branches',
    'service_locations', 'service_location_types',
    'products', 'product_types', 'seeds', 'services', 'audit_results',
    'producers', 'carriers', 'toll_tags',
  ],
  cliente: ['services'],
};

const ESCRITA_PADRAO: Record<PerfilRestrito, readonly string[]> = {
  funcionario: ['service_locations', 'producers', 'carriers'],
  cliente: [],
};

function ehPessoal(entidade: string) {
  return (ENTIDADES_PESSOAIS as readonly string[]).includes(entidade);
}

export function ehSoAcrescimo(entidade: string) {
  return (ENTIDADES_SO_ACRESCIMO as readonly string[]).includes(entidade);
}

/** Pode baixar as linhas desta entidade do banco. */
export function podeLerEntidade(perfil: Perfil, entidade: string): boolean {
  if (ehPessoal(entidade)) return false;
  if (perfil === 'gerencia') return true;
  if ((ENTIDADES_SO_GERENCIA as readonly string[]).includes(entidade)) return false;
  return politica.leitura[perfil].includes(entidade);
}

/** Pode criar, alterar e excluir linhas desta entidade no banco. */
export function podeEscreverEntidade(perfil: Perfil, entidade: string): boolean {
  if (ehPessoal(entidade)) return false;
  if (perfil === 'gerencia') return true;
  if (ehSoAcrescimo(entidade)) return false;
  if ((ENTIDADES_SO_GERENCIA as readonly string[]).includes(entidade)) return false;
  return politica.escrita[perfil].includes(entidade) && politica.leitura[perfil].includes(entidade);
}

/** Pode enviar linhas novas (inclui as entidades só de acréscimo). */
export function podeAcrescentarEntidade(perfil: Perfil, entidade: string): boolean {
  return podeEscreverEntidade(perfil, entidade) || (!ehPessoal(entidade) && ehSoAcrescimo(entidade));
}

/* ------------------------------------------------------------------ */
/* Política editável pela Gerência                                     */
/* ------------------------------------------------------------------ */

/**
 * As listas acima são o padrão de fábrica. A Gerência pode mudar telas,
 * cadastros e relatórios de Funcionário e Cliente em Configurações >
 * Usuários; a política fica no banco (tabela app_access_policy) e vale no
 * site e no servidor, que a recarrega a cada requisição autenticada.
 *
 * Fixos, fora da política: a Gerência sempre tem tudo; telas comuns
 * (início, ajuda...) ficam com todos; gestão de usuários, histórico,
 * workspace e a lista de usuários nunca são liberados a outros perfis,
 * para ninguém conseguir se dar mais acesso.
 */
export interface PoliticaAcesso {
  telas: Record<PerfilRestrito, MapaTelas>;
  leitura: Record<PerfilRestrito, string[]>;
  escrita: Record<PerfilRestrito, string[]>;
  relatorios: Record<PerfilRestrito, string[]>;
}

/** Todas as telas do sistema (o compilador avisa se faltar alguma). */
export const TODAS_TELAS = [
  'home', 'notifications', 'help', 'assistant', 'cockpit', 'dashboards', 'goals',
  'shipments', 'document-flow', 'structure', 'locations', 'products', 'services', 'seeds', 'inspection-results', 'document-rules',
  'finance-overview', 'bank-accounts', 'expense-cards', 'expense-categories', 'petty-cash', 'suppliers', 'banks',
  'employees', 'roles', 'performance', 'clients', 'producers', 'carriers', 'asset-catalog', 'toll-tags', 'reports',
  'appearance', 'workspace', 'notification-settings', 'users', 'activity', 'components',
] as const satisfies readonly ScreenId[];
type _TelasCompletas = Exclude<ScreenId, (typeof TODAS_TELAS)[number]> extends never ? true : never;
const _telasCompletas: _TelasCompletas = true;
void _telasCompletas;

export const TELAS_SO_GERENCIA = ['users', 'activity', 'workspace', 'components'] as const;
export const ENTIDADES_SO_GERENCIA = ['users'] as const;
export const TELAS_COMUNS = Object.keys(COMUNS) as ScreenId[];

/** Cadastros que a política controla, com o nome mostrado na tela. */
export const ENTIDADES_CONFIGURAVEIS: ReadonlyArray<{ id: string; rotulo: string; grupo: string }> = [
  { id: 'clients', rotulo: 'Clientes', grupo: 'Pessoas e parceiros' },
  { id: 'employees', rotulo: 'Colaboradores', grupo: 'Pessoas e parceiros' },
  { id: 'roles', rotulo: 'Cargos', grupo: 'Pessoas e parceiros' },
  { id: 'producers', rotulo: 'Produtores', grupo: 'Pessoas e parceiros' },
  { id: 'carriers', rotulo: 'Transportadoras', grupo: 'Pessoas e parceiros' },
  { id: 'suppliers', rotulo: 'Fornecedores', grupo: 'Financeiro' },
  { id: 'banks', rotulo: 'Bancos', grupo: 'Financeiro' },
  { id: 'bank_accounts', rotulo: 'Contas bancárias e saldos', grupo: 'Financeiro' },
  { id: 'expense_cards', rotulo: 'Cartões de despesa', grupo: 'Financeiro' },
  { id: 'payable_categories', rotulo: 'Categorias de contas a pagar', grupo: 'Financeiro' },
  { id: 'payable_doc_types', rotulo: 'Tipos de documento', grupo: 'Financeiro' },
  { id: 'goals', rotulo: 'Metas', grupo: 'Financeiro' },
  { id: 'coordinations', rotulo: 'Coordenações', grupo: 'Operação' },
  { id: 'supervisions', rotulo: 'Supervisões', grupo: 'Operação' },
  { id: 'branches', rotulo: 'Vínculos de filiais', grupo: 'Operação' },
  { id: 'service_locations', rotulo: 'Locais de serviço', grupo: 'Operação' },
  { id: 'service_location_types', rotulo: 'Tipos de local', grupo: 'Operação' },
  { id: 'file_types', rotulo: 'Tipos de arquivo', grupo: 'Operação' },
  { id: 'pending_types', rotulo: 'Tipos de pendência', grupo: 'Operação' },
  { id: 'products', rotulo: 'Produtos', grupo: 'Operação' },
  { id: 'product_types', rotulo: 'Tipos de produto', grupo: 'Operação' },
  { id: 'audit_results', rotulo: 'Resultados de auditoria', grupo: 'Operação' },
  { id: 'seeds', rotulo: 'Sementes restritivas', grupo: 'Operação' },
  { id: 'services', rotulo: 'Serviços técnicos', grupo: 'Operação' },
  { id: 'toll_tags', rotulo: 'Tags de pedágio', grupo: 'Operação' },
  { id: 'asset_categories', rotulo: 'Categorias de ativos', grupo: 'Patrimônio' },
  { id: 'brands', rotulo: 'Marcas de ativos', grupo: 'Patrimônio' },
];

/** Relatórios que a política pode liberar. */
export const RELATORIOS_CONFIGURAVEIS: ReadonlyArray<{ id: string; rotulo: string }> = [
  { id: 'producao-coordenacao', rotulo: 'Produção por coordenação' },
  { id: 'lancamentos-diarios', rotulo: 'Lançamentos diários de produção' },
  { id: 'serie-anual', rotulo: 'Produção e faturamento anual' },
  { id: 'metas-anuais', rotulo: 'Metas operacionais' },
  { id: 'colaboradores-atencao', rotulo: 'Colaboradores que precisam de atenção' },
  { id: 'ranking-bloqueios', rotulo: 'Ranking de bloqueios' },
  { id: 'matriz-colaboradores', rotulo: 'Colaboradores por coordenação e cargo' },
  { id: 'locais-embarque', rotulo: 'Locais de embarque e status do dia' },
  { id: 'locais-servico', rotulo: 'Locais de serviço cadastrados' },
  { id: 'tags-pedagio', rotulo: 'Tags de pedágio' },
  { id: 'faturamento', rotulo: 'Indicadores de faturamento' },
  { id: 'contas-bancarias', rotulo: 'Posição das contas bancárias' },
  { id: 'cartoes-despesa', rotulo: 'Cartões de despesa corporativos' },
  { id: 'rubricas-pagar', rotulo: 'Rubricas de contas a pagar' },
  { id: 'auditoria', rotulo: 'Trilha de auditoria' },
];

/** Cadastros que cada tela mostra: liberar a tela já sugere liberar os dados dela. */
export const ENTIDADES_DA_TELA: Partial<Record<ScreenId, readonly string[]>> = {
  'document-rules': ['file_types', 'pending_types'],
  structure: ['coordinations', 'supervisions', 'branches'],
  locations: ['service_locations', 'service_location_types'],
  products: ['products', 'product_types'],
  services: ['services'],
  seeds: ['seeds'],
  'inspection-results': ['audit_results'],
  'finance-overview': ['bank_accounts', 'expense_cards', 'goals'],
  'bank-accounts': ['bank_accounts'],
  'expense-cards': ['expense_cards'],
  'expense-categories': ['payable_categories', 'payable_doc_types'],
  goals: ['goals'],
  suppliers: ['suppliers'],
  banks: ['banks'],
  employees: ['employees', 'roles'],
  roles: ['roles'],
  clients: ['clients'],
  producers: ['producers'],
  carriers: ['carriers'],
  'toll-tags': ['toll_tags'],
  'asset-catalog': ['asset_categories', 'brands'],
};

const copiar = (r: Record<PerfilRestrito, readonly string[]>) => ({ funcionario: [...r.funcionario], cliente: [...r.cliente] });

export const POLITICA_PADRAO: PoliticaAcesso = Object.freeze({
  telas: { funcionario: { ...TELAS_PADRAO.funcionario }, cliente: { ...TELAS_PADRAO.cliente } },
  leitura: copiar(LEITURA_PADRAO),
  escrita: copiar(ESCRITA_PADRAO),
  relatorios: copiar(RELATORIOS_PADRAO),
}) as PoliticaAcesso;

let politica: PoliticaAcesso = POLITICA_PADRAO;

/** Política em vigor (a padrão até a do banco ser carregada). */
export function politicaAcesso(): PoliticaAcesso {
  return politica;
}

export function definirPoliticaAcesso(nova: PoliticaAcesso | null | undefined) {
  politica = nova ?? POLITICA_PADRAO;
}

/**
 * Lê uma política vinda do banco ou da tela e descarta o que não for
 * permitido: telas e cadastros desconhecidos, telas exclusivas da Gerência,
 * escrita sem leitura. Devolve `null` se o formato for inválido.
 */
export function normalizarPolitica(bruta: unknown, telasValidas: readonly string[], relatoriosValidos?: readonly string[]): PoliticaAcesso | null {
  if (!bruta || typeof bruta !== 'object') return null;
  const b = bruta as Record<string, any>;
  const entidadesValidas = new Set(ENTIDADES_CONFIGURAVEIS.map((e) => e.id));
  const telasOk = new Set(telasValidas.filter((t) => !(t in COMUNS) && !(TELAS_SO_GERENCIA as readonly string[]).includes(t)));
  const lista = (v: unknown, validos: (x: string) => boolean) =>
    Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && validos(x)))].slice(0, 200) : [];
  const saida: PoliticaAcesso = { telas: { funcionario: {}, cliente: {} }, leitura: { funcionario: [], cliente: [] }, escrita: { funcionario: [], cliente: [] }, relatorios: { funcionario: [], cliente: [] } };
  for (const perfil of PERFIS_RESTRITOS) {
    const telas = b.telas?.[perfil];
    if (telas && typeof telas === 'object') {
      for (const [tela, nivel] of Object.entries(telas)) {
        if (telasOk.has(tela) && (nivel === 'ver' || nivel === 'editar')) saida.telas[perfil][tela as ScreenId] = nivel;
      }
    }
    saida.leitura[perfil] = lista(b.leitura?.[perfil], (x) => entidadesValidas.has(x));
    saida.escrita[perfil] = lista(b.escrita?.[perfil], (x) => saida.leitura[perfil].includes(x));
    saida.relatorios[perfil] = lista(b.relatorios?.[perfil], (x) => (relatoriosValidos ?? RELATORIOS_CONFIGURAVEIS.map((r) => r.id)).includes(x));
  }
  return saida;
}

/* ------------------------------------------------------------------ */
/* Escopo do cliente                                                   */
/* ------------------------------------------------------------------ */

function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
}

/**
 * Uma ordem de serviço pertence ao cliente quando o nome da empresa
 * cadastrado no usuário aparece no nome do cliente da O.S.
 * Ex.: empresa "BRF" enxerga "BRF S.A."; "INPASA" enxerga todas as unidades INPASA.
 */
export function pertenceAoCliente(clienteDaOs: string, empresaDoUsuario: string | null | undefined): boolean {
  const empresa = normalizar(empresaDoUsuario ?? '');
  if (!empresa) return false;
  return ` ${normalizar(clienteDaOs)} `.includes(` ${empresa} `);
}
