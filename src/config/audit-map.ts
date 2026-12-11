import type { EntradaAuditoria } from '../services/audit-logger';

/**
 * Registro único de auditoria por chave de dados.
 *
 * Toda mutação detectada pelo hook de persistência é registrada
 * automaticamente usando estas entradas. O diff (adição, remoção ou
 * alteração) é calculado pelo hook e anexado à descrição.
 *
 * Não precisa ser importado pelos componentes: `usePersistentState`
 * consulta este mapa por conta própria.
 */
const MAPA: Record<string, EntradaAuditoria> = {
  /* -------------------------- Cadastros -------------------------- */
  'agrosphere.cadastros.usuarios': { acao: 'Usuários do sistema', modulo: 'Pessoas e acessos', descricao: 'Lista de usuários', tipo: 'edicao' },
  'agrosphere.cadastros.clientes': { acao: 'Clientes', modulo: 'Pessoas e parceiros', descricao: 'Base de clientes', tipo: 'edicao' },
  'agrosphere.cadastros.funcionarios': { acao: 'Colaboradores', modulo: 'Pessoas e parceiros', descricao: 'Quadro de colaboradores', tipo: 'edicao' },
  'agrosphere.cadastros.cargos': { acao: 'Cargos', modulo: 'Pessoas e parceiros', descricao: 'Matriz de cargos', tipo: 'edicao' },
  'agrosphere.cadastros.fornecedores': { acao: 'Fornecedores', modulo: 'Financeiro', descricao: 'Fornecedores homologados', tipo: 'edicao' },
  'agrosphere.cadastros.bancos': { acao: 'Instituições bancárias', modulo: 'Financeiro', descricao: 'Catálogo de bancos', tipo: 'edicao' },
  'agrosphere.cadastros.categorias-ativos': { acao: 'Categorias de ativos', modulo: 'Patrimônio', descricao: 'Categorias de equipamentos', tipo: 'edicao' },
  'agrosphere.cadastros.marcas': { acao: 'Marcas de ativos', modulo: 'Patrimônio', descricao: 'Marcas homologadas', tipo: 'edicao' },

  /* ------------------------- Financeiro -------------------------- */
  'agrosphere.admin.contas': { acao: 'Contas bancárias', modulo: 'Financeiro', descricao: 'Contas da tesouraria', tipo: 'edicao' },
  'agrosphere.admin.cartoes': { acao: 'Cartões de despesa', modulo: 'Financeiro', descricao: 'Cartões corporativos', tipo: 'edicao' },
  'agrosphere.admin.rubricas': { acao: 'Categorias de despesa', modulo: 'Financeiro', descricao: 'Rubricas de contas a pagar', tipo: 'edicao' },
  'agrosphere.admin.metas': { acao: 'Metas operacionais', modulo: 'Gestão', descricao: 'Metas mensais', tipo: 'edicao' },
  'agrosphere.admin.tipos-doc': { acao: 'Tipos de documento fiscal', modulo: 'Financeiro', descricao: 'Documentos aceitos no caixa', tipo: 'edicao' },

  /* -------------------------- Operação -------------------------- */
  'agrosphere.op.coordenacoes': { acao: 'Coordenações', modulo: 'Operações', descricao: 'Coordenações da malha', tipo: 'edicao' },
  'agrosphere.op.supervisoes': { acao: 'Supervisões', modulo: 'Operações', descricao: 'Supervisões da malha', tipo: 'edicao' },
  'agrosphere.op.vinculos': { acao: 'Vínculos cidade/supervisão', modulo: 'Operações', descricao: 'Cidades atendidas', tipo: 'edicao' },
  'agrosphere.op.locais': { acao: 'Locais de serviço', modulo: 'Operações', descricao: 'Bases, fazendas e terminais', tipo: 'edicao' },
  'agrosphere.op.tipos-local': { acao: 'Tipos de local', modulo: 'Operações', descricao: 'Tipos de local de serviço', tipo: 'edicao' },
  'agrosphere.op.tipos-arquivo': { acao: 'Tipos de arquivo', modulo: 'Operações', descricao: 'Tipos de arquivo do Integra', tipo: 'edicao' },
  'agrosphere.op.tipos-pendencia': { acao: 'Tipos de pendência', modulo: 'Operações', descricao: 'Pendências do Integra', tipo: 'edicao' },
  'agrosphere.op.produtores': { acao: 'Produtores', modulo: 'Pessoas e parceiros', descricao: 'Produtores e origens', tipo: 'edicao' },
  'agrosphere.op.produtos': { acao: 'Produtos', modulo: 'Operações', descricao: 'Catálogo de produtos', tipo: 'edicao' },
  'agrosphere.op.tipos-produto': { acao: 'Tipos de produto', modulo: 'Operações', descricao: 'Classificação de produtos', tipo: 'edicao' },
  'agrosphere.op.transportadoras': { acao: 'Transportadoras', modulo: 'Pessoas e parceiros', descricao: 'Transportadoras parceiras', tipo: 'edicao' },
  'agrosphere.op.resultados': { acao: 'Resultados de auditoria', modulo: 'Operações', descricao: 'Resultados de inspeção', tipo: 'edicao' },
  'agrosphere.op.sementes': { acao: 'Sementes restritivas', modulo: 'Operações', descricao: 'Sementes e contaminantes', tipo: 'edicao' },
  'agrosphere.op.servicos': { acao: 'Serviços técnicos', modulo: 'Operações', descricao: 'Serviços prestados', tipo: 'edicao' },
  'agrosphere.op.tags': { acao: 'Tags de pedágio', modulo: 'Patrimônio', descricao: 'Estoque de tags', tipo: 'edicao' },

  /* ------------------------ Plataforma -------------------------- */
  'agrosphere.notifications': { acao: 'Notificações', modulo: 'Plataforma', descricao: 'Central de notificações', tipo: 'edicao' },
  'agrosphere.audit-logs': { acao: 'Trilha de auditoria', modulo: 'Auditoria', descricao: 'Registros de atividade', tipo: 'configuracao' },
  'agrosphere.preferences': { acao: 'Preferências do workspace', modulo: 'Configurações', descricao: 'Configurações da interface', tipo: 'configuracao' },
  'agrosphere.theme': { acao: 'Tema da interface', modulo: 'Configurações', descricao: 'Tema selecionado', tipo: 'configuracao' },
  'agrosphere.onboarding': { acao: 'Primeiros passos', modulo: 'Configurações', descricao: 'Etapas do onboarding', tipo: 'configuracao' },
  'agrosphere.gestao.widgets': { acao: 'Widgets de indicadores', modulo: 'Gestão', descricao: 'Widgets ativos nos painéis', tipo: 'configuracao' },
  'agrosphere.navigation.recent': { acao: 'Páginas recentes', modulo: 'Plataforma', descricao: 'Acessos recentes', tipo: 'configuracao' },
  'agrosphere.relatorios.exportacoes': { acao: 'Exportações de relatórios', modulo: 'Relatórios', descricao: 'Histórico de exportações', tipo: 'exportacao' },
};

export function obterAuditoria(chave: string): EntradaAuditoria | null {
  return MAPA[chave] ?? null;
}

/** Chaves cobertas pela auditoria automática (exibido no guia de auditoria). */
export const AUDIT_KEYS = Object.keys(MAPA);
