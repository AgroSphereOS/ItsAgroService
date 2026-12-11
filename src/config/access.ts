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

type MapaTelas = Partial<Record<ScreenId, NivelAcesso>>;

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

const TELAS: Record<Exclude<Perfil, 'gerencia'>, MapaTelas> = {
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
  return TELAS[perfil][tela] ?? null;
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

const RELATORIOS: Record<Exclude<Perfil, 'gerencia'>, readonly string[]> = {
  funcionario: ['locais-embarque', 'locais-servico', 'tags-pedagio'],
  // As linhas do cliente são filtradas pela empresa vinculada ao usuário.
  cliente: ['locais-embarque'],
};

export function podeVerRelatorio(perfil: Perfil, relatorioId: string): boolean {
  if (perfil === 'gerencia') return true;
  return RELATORIOS[perfil].includes(relatorioId);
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

const LEITURA: Record<Exclude<Perfil, 'gerencia'>, readonly string[]> = {
  funcionario: [
    'clients', 'coordinations', 'supervisions', 'branches',
    'service_locations', 'service_location_types',
    'products', 'product_types', 'seeds', 'services', 'audit_results',
    'producers', 'carriers', 'toll_tags',
  ],
  cliente: ['services'],
};

const ESCRITA: Record<Exclude<Perfil, 'gerencia'>, readonly string[]> = {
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
  return LEITURA[perfil].includes(entidade);
}

/** Pode criar, alterar e excluir linhas desta entidade no banco. */
export function podeEscreverEntidade(perfil: Perfil, entidade: string): boolean {
  if (ehPessoal(entidade)) return false;
  if (perfil === 'gerencia') return true;
  if (ehSoAcrescimo(entidade)) return false;
  return ESCRITA[perfil].includes(entidade);
}

/** Pode enviar linhas novas (inclui as entidades só de acréscimo). */
export function podeAcrescentarEntidade(perfil: Perfil, entidade: string): boolean {
  return podeEscreverEntidade(perfil, entidade) || (!ehPessoal(entidade) && ehSoAcrescimo(entidade));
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
