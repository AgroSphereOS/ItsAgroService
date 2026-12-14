import {
  Banknote, ClipboardList, CreditCard, FileChartColumn, Gauge, History, MapPinned, Scale, Target, Tag, Truck, Users,
  type LucideIcon,
} from 'lucide-react';
import type { Painel } from '../dados/dados';
import type { AuditLogRecord, CartaoDespesaRecord, ContaBancariaRecord, MetaMensalRecord, RubricaContaPagarRecord } from './administracao-data';
import type { LocalServicoRecord, TagPedagioRecord } from './operacao-data';

/* ----------------------------- TIPOS ----------------------------- */

export type CategoriaRelatorio = 'Produção' | 'Pessoas' | 'Financeiro' | 'Operação' | 'Auditoria';
export type FormatoColuna = 'texto' | 'numero' | 'moeda' | 'percentual';

export interface ColunaRelatorio {
  key: string;
  header: string;
  formato?: FormatoColuna;
}

export type LinhaRelatorio = { id: string } & Record<string, string | number>;

export interface RelatorioDef {
  id: string;
  titulo: string;
  descricao: string;
  categoria: CategoriaRelatorio;
  icone: LucideIcon;
  colunas: ColunaRelatorio[];
  gerar: () => LinhaRelatorio[];
}

export interface FontesRelatorio {
  contas: ContaBancariaRecord[];
  cartoes: CartaoDespesaRecord[];
  rubricas: RubricaContaPagarRecord[];
  metas: MetaMensalRecord[];
  tags: TagPedagioRecord[];
  locais: LocalServicoRecord[];
  logs: AuditLogRecord[];
  /** Dados dos painéis, já recortados para o perfil pelo servidor. */
  painel: Painel;
}

/* ------------------------- FORMATAÇÃO ---------------------------- */

const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nfMax2 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** Texto para tela (com símbolo e separadores). */
export function formatarValorTela(valor: string | number, formato: FormatoColuna = 'texto'): string {
  if (typeof valor === 'string') return valor || '—';
  if (formato === 'moeda') return brl.format(valor);
  if (formato === 'percentual') return `${nf2.format(valor)}%`;
  if (formato === 'numero') return nfMax2.format(valor);
  return nfMax2.format(valor);
}

/** Texto para CSV pt-BR: números sem agrupamento, para o Excel reconhecer como valor. */
export function formatarValorCsv(valor: string | number): string {
  if (typeof valor === 'string') return valor;
  return valor.toLocaleString('pt-BR', { useGrouping: false, maximumFractionDigits: 2 });
}

/* ------------------------- CATÁLOGO ------------------------------ */

export function construirCatalogo(fontes: FontesRelatorio): RelatorioDef[] {
  const {
    CARGOS_MATRIZ, COLABORADORES_ATENCAO, COORDENACOES_PRODUCAO, FATURAMENTO_INDICADORES,
    LANCAMENTOS_DIARIOS, LOCAIS_MAPA, MATRIZ_COLABORADORES, RANKING_BLOQUEIOS, SERIE_ANUAL,
  } = fontes.painel;
  return [
    {
      id: 'producao-coordenacao',
      titulo: 'Produção por coordenação',
      descricao: 'Efetivo, meta, produção do dia e percentuais por coordenação.',
      categoria: 'Produção',
      icone: Gauge,
      colunas: [
        { key: 'coordenacao', header: 'Coordenação' },
        { key: 'fte', header: 'FTE', formato: 'numero' },
        { key: 'meta', header: 'Meta (t)', formato: 'numero' },
        { key: 'producaoDia', header: 'Produção do dia (t)', formato: 'numero' },
        { key: 'percentualMeta', header: '% da meta', formato: 'percentual' },
        { key: 'percentualVolume', header: '% do volume', formato: 'percentual' },
      ],
      gerar: () => COORDENACOES_PRODUCAO.map((r) => ({
        id: r.id, coordenacao: r.coordenacao, fte: r.fte, meta: r.meta,
        producaoDia: r.producaoDia, percentualMeta: r.percentualMeta, percentualVolume: r.percentualVolume,
      })),
    },
    {
      id: 'lancamentos-diarios',
      titulo: 'Lançamentos diários de produção',
      descricao: 'Cada colaborador lançado no dia, com contrato, posto e toneladas.',
      categoria: 'Produção',
      icone: Target,
      colunas: [
        { key: 'nome', header: 'Colaborador' },
        { key: 'funcao', header: 'Função' },
        { key: 'contrato', header: 'Contrato' },
        { key: 'coordenacao', header: 'Coordenação' },
        { key: 'supervisao', header: 'Supervisão' },
        { key: 'data', header: 'Data' },
        { key: 'tons', header: 'Toneladas', formato: 'numero' },
      ],
      gerar: () => LANCAMENTOS_DIARIOS.map((r) => ({
        id: r.id, nome: r.nome, funcao: r.funcao, contrato: r.contrato,
        coordenacao: r.coordenacao, supervisao: r.supervisao, data: r.data, tons: r.tons,
      })),
    },
    {
      id: 'serie-anual',
      titulo: 'Produção e faturamento anual',
      descricao: 'Série mensal de produção (t) e faturamento (R$) do ano.',
      categoria: 'Produção',
      icone: FileChartColumn,
      colunas: [
        { key: 'mes', header: 'Mês' },
        { key: 'producao', header: 'Produção (t)', formato: 'numero' },
        { key: 'faturamento', header: 'Faturamento (R$)', formato: 'moeda' },
      ],
      gerar: () => SERIE_ANUAL.map((s, i) => ({ id: `s${i}`, mes: s.mes, producao: s.producao, faturamento: s.faturamento })),
    },
    {
      id: 'metas-anuais',
      titulo: 'Metas operacionais',
      descricao: 'Metas mensais cadastradas em Administração, em todos os anos.',
      categoria: 'Produção',
      icone: Target,
      colunas: [
        { key: 'ano', header: 'Ano' },
        { key: 'mes', header: 'Mês' },
        { key: 'toneladas', header: 'Meta (t)', formato: 'numero' },
      ],
      gerar: () => fontes.metas
        .slice()
        .sort((a, b) => (a.ano - b.ano) || (a.mes - b.mes))
        .map((m) => ({ id: `${m.ano}-${m.mes}`, ano: m.ano, mes: m.mes, toneladas: m.toneladas })),
    },
    {
      id: 'colaboradores-atencao',
      titulo: 'Colaboradores que precisam de atenção',
      descricao: 'Pendências ativas que podem bloquear a operação no dia.',
      categoria: 'Pessoas',
      icone: ClipboardList,
      colunas: [
        { key: 'funcionario', header: 'Colaborador' },
        { key: 'problema', header: 'Problema' },
        { key: 'tempo', header: 'Tempo' },
        { key: 'coordenacao', header: 'Coordenação' },
        { key: 'supervisao', header: 'Supervisão' },
        { key: 'os', header: 'O.S.' },
      ],
      gerar: () => COLABORADORES_ATENCAO.map((r) => ({
        id: r.id, funcionario: r.funcionario, problema: r.problema, tempo: r.tempo,
        coordenacao: r.coordenacao, supervisao: r.supervisao, os: r.os,
      })),
    },
    {
      id: 'ranking-bloqueios',
      titulo: 'Ranking de bloqueios',
      descricao: 'Colaboradores com mais bloqueios registrados no período.',
      categoria: 'Pessoas',
      icone: Users,
      colunas: [
        { key: 'posicao', header: 'Posição' },
        { key: 'colaborador', header: 'Colaborador' },
        { key: 'coordenacao', header: 'Coordenação' },
        { key: 'bloqueios', header: 'Bloqueios', formato: 'numero' },
      ],
      gerar: () => RANKING_BLOQUEIOS.map((r) => ({
        id: String(r.posicao), posicao: r.posicao, colaborador: r.colaborador,
        coordenacao: r.coordenacao, bloqueios: r.bloqueios,
      })),
    },
    {
      id: 'matriz-colaboradores',
      titulo: 'Colaboradores por coordenação e cargo',
      descricao: 'Matriz de distribuição do efetivo entre coordenações e funções.',
      categoria: 'Pessoas',
      icone: Users,
      colunas: [
        { key: 'coordenacao', header: 'Coordenação' },
        ...CARGOS_MATRIZ.map((cargo) => ({ key: cargo, header: cargo, formato: 'numero' as const })),
        { key: 'total', header: 'Total', formato: 'numero' },
      ],
      gerar: () => MATRIZ_COLABORADORES.map((r) => {
        const linha: LinhaRelatorio = { id: r.id, coordenacao: r.coordenacao, total: r.total };
        CARGOS_MATRIZ.forEach((cargo) => { linha[cargo] = r.valores[cargo] ?? 0; });
        return linha;
      }),
    },
    {
      id: 'locais-embarque',
      titulo: 'Locais de embarque e status do dia',
      descricao: 'Pontos plotados no mapa de embarque com O.S., check-in e volume.',
      categoria: 'Operação',
      icone: MapPinned,
      colunas: [
        { key: 'cidade', header: 'Cidade' },
        { key: 'uf', header: 'UF' },
        { key: 'os', header: 'O.S.' },
        { key: 'cliente', header: 'Cliente' },
        { key: 'checkin', header: 'Check-in' },
        { key: 'embarcadoHoje', header: 'Embarcado hoje (t)', formato: 'numero' },
        { key: 'status', header: 'Status' },
      ],
      gerar: () => LOCAIS_MAPA.map((l) => ({
        id: l.id, cidade: l.cidade, uf: l.uf, os: l.os, cliente: l.cliente,
        checkin: l.checkin ? 'Realizado' : 'Não realizado', embarcadoHoje: l.embarcadoHoje, status: l.status,
      })),
    },
    {
      id: 'locais-servico',
      titulo: 'Locais de serviço cadastrados',
      descricao: 'Bases, fazendas e terminais com distância máxima e supervisão.',
      categoria: 'Operação',
      icone: Truck,
      colunas: [
        { key: 'nome', header: 'Nome' },
        { key: 'tipo', header: 'Tipo' },
        { key: 'localizacao', header: 'Localização' },
        { key: 'telefone', header: 'Telefone' },
        { key: 'distanciaMaximaKm', header: 'Distância máx. (km)', formato: 'numero' },
        { key: 'supervisaoNome', header: 'Supervisão' },
      ],
      gerar: () => fontes.locais.map((l) => ({
        id: l.id, nome: l.nome, tipo: l.tipo, localizacao: l.localizacao, telefone: l.telefone,
        distanciaMaximaKm: l.distanciaMaximaKm, supervisaoNome: l.supervisaoNome,
      })),
    },
    {
      id: 'tags-pedagio',
      titulo: 'Tags de pedágio',
      descricao: 'Estoque de tags com status, transportadora e veículo vinculados.',
      categoria: 'Operação',
      icone: Tag,
      colunas: [
        { key: 'numero', header: 'Número da tag' },
        { key: 'status', header: 'Status' },
        { key: 'transportadora', header: 'Transportadora' },
        { key: 'veiculo', header: 'Veículo' },
      ],
      gerar: () => fontes.tags.map((t) => ({
        id: t.id, numero: t.numero, status: t.status,
        transportadora: t.transportadora ?? '—', veiculo: t.veiculo ?? '—',
      })),
    },
    {
      id: 'faturamento',
      titulo: 'Indicadores de faturamento',
      descricao: 'Atrasos de aprovação, notas fiscais pendentes e volumes não faturados.',
      categoria: 'Financeiro',
      icone: Scale,
      colunas: [
        { key: 'rotulo', header: 'Indicador' },
        { key: 'valor', header: 'Valor', formato: 'numero' },
        { key: 'unidade', header: 'Unidade' },
      ],
      gerar: () => FATURAMENTO_INDICADORES.map((f, i) => ({
        id: `f${i}`,
        rotulo: f.rotulo,
        valor: f.valor,
        unidade: f.formato === 'moeda' ? 'R$' : 't',
      })),
    },
    {
      id: 'contas-bancarias',
      titulo: 'Posição das contas bancárias',
      descricao: 'Saldo de cada conta da tesouraria e tipo de aplicação.',
      categoria: 'Financeiro',
      icone: Banknote,
      colunas: [
        { key: 'identificacao', header: 'Conta' },
        { key: 'bancoNome', header: 'Banco' },
        { key: 'agencia', header: 'Agência' },
        { key: 'conta', header: 'Conta nº' },
        { key: 'tipo', header: 'Tipo' },
        { key: 'saldo', header: 'Saldo (R$)', formato: 'moeda' },
      ],
      gerar: () => fontes.contas.map((c) => ({
        id: c.id, identificacao: c.identificacao, bancoNome: c.bancoNome, agencia: c.agencia,
        conta: c.conta, tipo: c.tipo, saldo: c.saldo,
      })),
    },
    {
      id: 'cartoes-despesa',
      titulo: 'Cartões de despesa corporativos',
      descricao: 'Limites mensais, titulares e situação de cada cartão.',
      categoria: 'Financeiro',
      icone: CreditCard,
      colunas: [
        { key: 'nome', header: 'Identificação' },
        { key: 'titular', header: 'Titular' },
        { key: 'bandeira', header: 'Bandeira' },
        { key: 'finalQuatro', header: 'Final' },
        { key: 'limiteMensal', header: 'Limite mensal (R$)', formato: 'moeda' },
        { key: 'ativo', header: 'Ativo' },
      ],
      gerar: () => fontes.cartoes.map((c) => ({
        id: c.id, nome: c.nome, titular: c.titular, bandeira: c.bandeira, finalQuatro: c.finalQuatro,
        limiteMensal: c.limiteMensal, ativo: c.ativo ? 'Sim' : 'Não',
      })),
    },
    {
      id: 'rubricas-pagar',
      titulo: 'Rubricas de contas a pagar',
      descricao: 'Centros de custo e visibilidade de cada rubrica no aplicativo.',
      categoria: 'Financeiro',
      icone: Banknote,
      colunas: [
        { key: 'grupo', header: 'Grupo' },
        { key: 'nome', header: 'Rubrica' },
        { key: 'visivel', header: 'Visível no app' },
      ],
      gerar: () => fontes.rubricas.map((r) => ({
        id: r.id, grupo: r.grupo, nome: r.nome, visivel: r.visivelNoAplicativo ? 'Sim' : 'Não',
      })),
    },
    {
      id: 'auditoria',
      titulo: 'Trilha de auditoria',
      descricao: 'Ações registradas no sistema com data, hora, responsável e módulo.',
      categoria: 'Auditoria',
      icone: History,
      colunas: [
        { key: 'dataHora', header: 'Data e hora' },
        { key: 'usuario', header: 'Responsável' },
        { key: 'modulo', header: 'Módulo' },
        { key: 'acao', header: 'Ação' },
        { key: 'descricao', header: 'Descrição' },
      ],
      gerar: () => fontes.logs.map((l) => ({
        id: l.id,
        dataHora: new Date(l.dataHora).toLocaleString('pt-BR'),
        usuario: l.usuario, modulo: l.modulo, acao: l.acao, descricao: l.descricao,
      })),
    },
  ];
}

export const CATEGORIAS_RELATORIO: CategoriaRelatorio[] = ['Produção', 'Pessoas', 'Operação', 'Financeiro', 'Auditoria'];
