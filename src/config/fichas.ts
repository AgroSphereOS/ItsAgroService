/**
 * Fichas dos cadastros: o que aparece no painel lateral de cada registro e
 * quais campos aceitam edição rápida.
 *
 * Uma ficha é aberta de qualquer lugar onde o registro aparece (lista do
 * cadastro, painéis de outras áreas, resumos). Quem pode editar é decidido
 * pela permissão do perfil na coleção (config/access.ts), não pela tela.
 */
import { isValidCnpj, isValidCpf, onlyDigits } from '../utils/document-validation';

export type TipoCampo = 'texto' | 'textarea' | 'email' | 'telefone' | 'cnpj' | 'cpf' | 'documento' | 'numero' | 'moeda' | 'data' | 'select' | 'booleano' | 'uf';

export interface CampoFicha {
  chave: string;
  rotulo: string;
  tipo?: TipoCampo;
  opcoes?: readonly string[];
  /** Campos calculados ou de sistema não são editáveis. */
  editavel?: boolean;
  obrigatorio?: boolean;
  copiavel?: boolean;
  /** Texto curto de ajuda abaixo do campo em edição. */
  ajuda?: string;
  min?: number;
  max?: number;
}

export interface SecaoFicha {
  titulo: string;
  campos: CampoFicha[];
}

export interface DefinicaoFicha {
  /** Nome do tipo de registro no singular ("cliente"). */
  nome: string;
  titulo: (r: Record<string, unknown>) => string;
  subtitulo?: (r: Record<string, unknown>) => string;
  /** Campo exibido como selo no topo (status, situação). */
  selo?: string;
  secoes: SecaoFicha[];
  /** Permite excluir o registro pela ficha. */
  excluivel?: boolean;
}

export const UFS = ['AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA', 'PB', 'PE', 'PI', 'PR', 'RJ', 'RN', 'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO'] as const;

const t = (r: Record<string, unknown>, k: string) => String(r[k] ?? '');
const SN = { tipo: 'booleano' as const };

export const FICHAS: Record<string, DefinicaoFicha> = {
  /* ---------------------------- Pessoas ---------------------------- */
  'agrosphere.cadastros.clientes': {
    nome: 'cliente', titulo: (r) => t(r, 'razaoSocial'), subtitulo: (r) => `${t(r, 'code')} · ${t(r, 'cidade')}/${t(r, 'uf')}`, selo: 'status', excluivel: true,
    secoes: [
      { titulo: 'Identificação', campos: [
        { chave: 'razaoSocial', rotulo: 'Razão social', obrigatorio: true },
        { chave: 'nomeFantasia', rotulo: 'Nome fantasia' },
        { chave: 'cnpj', rotulo: 'CNPJ', tipo: 'cnpj', obrigatorio: true, copiavel: true },
        { chave: 'nivel', rotulo: 'Nível', tipo: 'select', opcoes: ['Nacional', 'Regional', 'Final'] },
        { chave: 'holdingPai', rotulo: 'Grupo / holding' },
        { chave: 'status', rotulo: 'Situação', tipo: 'select', opcoes: ['Ativo', 'Inativo'] },
      ] },
      { titulo: 'Contato e localização', campos: [
        { chave: 'email', rotulo: 'E-mail fiscal', tipo: 'email', copiavel: true },
        { chave: 'telefone', rotulo: 'Telefone', tipo: 'telefone', copiavel: true },
        { chave: 'cidade', rotulo: 'Cidade', obrigatorio: true },
        { chave: 'uf', rotulo: 'UF', tipo: 'uf' },
      ] },
      { titulo: 'Sistema', campos: [{ chave: 'code', rotulo: 'Código', editavel: false, copiavel: true }] },
    ],
  },
  'agrosphere.cadastros.funcionarios': {
    nome: 'colaborador', titulo: (r) => t(r, 'nome'), subtitulo: (r) => `${t(r, 'code')} · ${t(r, 'cargo')}`, selo: 'situacao', excluivel: true,
    secoes: [
      { titulo: 'Dados pessoais', campos: [
        { chave: 'nome', rotulo: 'Nome completo', obrigatorio: true },
        { chave: 'cpf', rotulo: 'CPF', tipo: 'cpf', obrigatorio: true, copiavel: true },
      ] },
      { titulo: 'Vínculo', campos: [
        { chave: 'cargo', rotulo: 'Cargo', obrigatorio: true },
        { chave: 'supervisao', rotulo: 'Supervisão' },
        { chave: 'tipoContrato', rotulo: 'Contrato', tipo: 'select', opcoes: ['Efetivo', 'Intermitente', 'Diarista'] },
        { chave: 'admissao', rotulo: 'Admissão', tipo: 'data' },
        { chave: 'situacao', rotulo: 'Situação', tipo: 'select', opcoes: ['Ativo', 'Férias', 'Desligado'] },
        { chave: 'dataDesligamento', rotulo: 'Desligamento', tipo: 'data' },
      ] },
    ],
  },
  'agrosphere.cadastros.cargos': {
    nome: 'cargo', titulo: (r) => t(r, 'nome'), subtitulo: (r) => `${t(r, 'tipo')} · ${t(r, 'totalFuncionarios')} colaboradores`, excluivel: true,
    secoes: [{ titulo: 'Cargo', campos: [
      { chave: 'nome', rotulo: 'Nome', obrigatorio: true },
      { chave: 'tipo', rotulo: 'Tipo', tipo: 'select', opcoes: ['Administrativo', 'Operacional', 'Diretoria'] },
      { chave: 'descricao', rotulo: 'Descrição', tipo: 'textarea' },
      { chave: 'coordenador', rotulo: 'É coordenador', ...SN },
      { chave: 'supervisor', rotulo: 'É supervisor', ...SN },
      { chave: 'totalFuncionarios', rotulo: 'Colaboradores', tipo: 'numero', editavel: false },
    ] }],
  },
  'agrosphere.op.produtores': {
    nome: 'produtor', titulo: (r) => t(r, 'nome'), subtitulo: (r) => `${t(r, 'cidade')}/${t(r, 'uf')}`, selo: 'ativo', excluivel: true,
    secoes: [
      { titulo: 'Identificação', campos: [
        { chave: 'nome', rotulo: 'Nome / razão social', obrigatorio: true },
        { chave: 'tipoDocumento', rotulo: 'Tipo de documento', tipo: 'select', opcoes: ['CPF', 'CNPJ'] },
        { chave: 'documento', rotulo: 'Documento', tipo: 'documento', obrigatorio: true, copiavel: true },
        { chave: 'ativo', rotulo: 'Ativo', ...SN },
      ] },
      { titulo: 'Contato', campos: [
        { chave: 'telefone', rotulo: 'Telefone', tipo: 'telefone', copiavel: true },
        { chave: 'cidade', rotulo: 'Cidade', obrigatorio: true },
        { chave: 'uf', rotulo: 'UF', tipo: 'uf' },
      ] },
    ],
  },
  'agrosphere.op.transportadoras': {
    nome: 'transportadora', titulo: (r) => t(r, 'nome'), subtitulo: (r) => t(r, 'regiao'), selo: 'status', excluivel: true,
    secoes: [
      { titulo: 'Empresa', campos: [
        { chave: 'nome', rotulo: 'Nome', obrigatorio: true },
        { chave: 'cnpj', rotulo: 'CNPJ', tipo: 'cnpj', copiavel: true },
        { chave: 'regiao', rotulo: 'Região de atuação' },
        { chave: 'status', rotulo: 'Situação', tipo: 'select', opcoes: ['Ativa', 'Inativa'] },
        { chave: 'telefone', rotulo: 'Telefone', tipo: 'telefone', copiavel: true },
      ] },
      { titulo: 'Contato', campos: [
        { chave: 'contato', rotulo: 'Pessoa de contato' },
        { chave: 'telefoneContato', rotulo: 'Telefone do contato', tipo: 'telefone', copiavel: true },
      ] },
    ],
  },

  /* ---------------------------- Financeiro ---------------------------- */
  'agrosphere.cadastros.fornecedores': {
    nome: 'fornecedor', titulo: (r) => t(r, 'nome'), subtitulo: (r) => `${t(r, 'categoria')} · ${t(r, 'cidade')}/${t(r, 'uf')}`, selo: 'status', excluivel: true,
    secoes: [
      { titulo: 'Empresa', campos: [
        { chave: 'nome', rotulo: 'Nome', obrigatorio: true },
        { chave: 'cnpj', rotulo: 'CNPJ', tipo: 'cnpj', copiavel: true },
        { chave: 'categoria', rotulo: 'Categoria' },
        { chave: 'status', rotulo: 'Homologação', tipo: 'select', opcoes: ['Homologado', 'Em Análise'] },
      ] },
      { titulo: 'Contato', campos: [
        { chave: 'email', rotulo: 'E-mail', tipo: 'email', copiavel: true },
        { chave: 'telefone', rotulo: 'Telefone', tipo: 'telefone', copiavel: true },
        { chave: 'cidade', rotulo: 'Cidade' },
        { chave: 'uf', rotulo: 'UF', tipo: 'uf' },
      ] },
    ],
  },
  'agrosphere.cadastros.bancos': {
    nome: 'banco', titulo: (r) => `${t(r, 'numero')} · ${t(r, 'nome')}`, subtitulo: (r) => t(r, 'nomeCompleto'), selo: 'status', excluivel: true,
    secoes: [{ titulo: 'Instituição', campos: [
      { chave: 'numero', rotulo: 'Código', obrigatorio: true },
      { chave: 'nome', rotulo: 'Nome curto', obrigatorio: true },
      { chave: 'nomeCompleto', rotulo: 'Nome completo' },
      { chave: 'status', rotulo: 'Situação', tipo: 'select', opcoes: ['Operando', 'Suspenso'] },
      { chave: 'contasVinculadas', rotulo: 'Contas vinculadas', tipo: 'numero', editavel: false },
    ] }],
  },
  'agrosphere.admin.contas': {
    nome: 'conta bancária', titulo: (r) => t(r, 'identificacao'), subtitulo: (r) => `${t(r, 'bancoCodigo')} · ${t(r, 'bancoNome')}`, excluivel: true,
    secoes: [
      { titulo: 'Conta', campos: [
        { chave: 'identificacao', rotulo: 'Identificação', obrigatorio: true },
        { chave: 'tipo', rotulo: 'Tipo', tipo: 'select', opcoes: ['Corrente', 'Aplicação', 'Cartão Pré-pago'] },
        { chave: 'agencia', rotulo: 'Agência', copiavel: true },
        { chave: 'conta', rotulo: 'Conta', copiavel: true },
        { chave: 'saldo', rotulo: 'Saldo atual', tipo: 'moeda', ajuda: 'Atualize com o extrato do dia.' },
      ] },
      { titulo: 'Banco', campos: [
        { chave: 'bancoCodigo', rotulo: 'Código do banco' },
        { chave: 'bancoNome', rotulo: 'Banco' },
        { chave: 'criadaEm', rotulo: 'Cadastrada em', tipo: 'data', editavel: false },
      ] },
    ],
  },
  'agrosphere.admin.cartoes': {
    nome: 'cartão', titulo: (r) => t(r, 'nome'), subtitulo: (r) => `${t(r, 'bandeira')} final ${t(r, 'finalQuatro')}`, selo: 'ativo', excluivel: true,
    secoes: [{ titulo: 'Cartão', campos: [
      { chave: 'nome', rotulo: 'Nome', obrigatorio: true },
      { chave: 'titular', rotulo: 'Titular' },
      { chave: 'bandeira', rotulo: 'Bandeira', tipo: 'select', opcoes: ['Visa', 'Mastercard', 'Elo'] },
      { chave: 'finalQuatro', rotulo: 'Final', editavel: false },
      { chave: 'limiteMensal', rotulo: 'Limite mensal', tipo: 'moeda' },
      { chave: 'diaFechamento', rotulo: 'Dia de fechamento', tipo: 'numero', min: 1, max: 31 },
      { chave: 'diaVencimento', rotulo: 'Dia de vencimento', tipo: 'numero', min: 1, max: 31 },
      { chave: 'ativo', rotulo: 'Ativo', ...SN },
    ] }],
  },
  'agrosphere.admin.rubricas': {
    nome: 'categoria de contas a pagar', titulo: (r) => t(r, 'nome'), subtitulo: (r) => t(r, 'grupo'), selo: 'ativo', excluivel: true,
    secoes: [{ titulo: 'Categoria', campos: [
      { chave: 'nome', rotulo: 'Nome', obrigatorio: true },
      { chave: 'grupo', rotulo: 'Grupo', tipo: 'select', opcoes: ['RH', 'Administrativo', 'Caixa Operacional', 'Jurídico', 'Adiantamentos'] },
      { chave: 'visivelNoAplicativo', rotulo: 'Aparece no aplicativo', ...SN },
      { chave: 'ativo', rotulo: 'Ativa', ...SN },
    ] }],
  },
  'agrosphere.admin.tipos-doc': {
    nome: 'tipo de documento', titulo: (r) => t(r, 'nome'), excluivel: true,
    secoes: [{ titulo: 'Documento', campos: [
      { chave: 'nome', rotulo: 'Nome', obrigatorio: true },
      { chave: 'visivelNoAplicativo', rotulo: 'Aparece no aplicativo', ...SN },
      { chave: 'exigeFiscal', rotulo: 'Exige documento fiscal', ...SN },
    ] }],
  },

  /* ---------------------------- Patrimônio ---------------------------- */
  'agrosphere.cadastros.categorias-ativos': {
    nome: 'categoria de ativo', titulo: (r) => t(r, 'nome'), subtitulo: (r) => t(r, 'tipo'), excluivel: true,
    secoes: [{ titulo: 'Categoria', campos: [
      { chave: 'nome', rotulo: 'Nome', obrigatorio: true },
      { chave: 'tipo', rotulo: 'Tipo', tipo: 'select', opcoes: ['Equipamento', 'TI & Telecom', 'Veículos'] },
      { chave: 'criticidade', rotulo: 'Criticidade', tipo: 'select', opcoes: ['Alta', 'Média', 'Normal'] },
      { chave: 'totalAtivos', rotulo: 'Ativos', tipo: 'numero', editavel: false },
    ] }],
  },
  'agrosphere.cadastros.marcas': {
    nome: 'marca', titulo: (r) => t(r, 'nome'), subtitulo: (r) => t(r, 'origem'), excluivel: true,
    secoes: [{ titulo: 'Marca', campos: [
      { chave: 'nome', rotulo: 'Nome', obrigatorio: true },
      { chave: 'origem', rotulo: 'Origem' },
      { chave: 'categoriaPadrao', rotulo: 'Categoria padrão' },
      { chave: 'totalItens', rotulo: 'Itens', tipo: 'numero', editavel: false },
    ] }],
  },
  'agrosphere.op.tags': {
    nome: 'tag de pedágio', titulo: (r) => `Tag ${t(r, 'numero')}`, subtitulo: (r) => t(r, 'transportadora') || 'Sem transportadora', selo: 'status', excluivel: true,
    secoes: [{ titulo: 'Tag', campos: [
      { chave: 'numero', rotulo: 'Número', editavel: false, copiavel: true },
      { chave: 'status', rotulo: 'Situação', tipo: 'select', opcoes: ['Disponível', 'Vinculada', 'Bloqueada'] },
      { chave: 'transportadora', rotulo: 'Transportadora' },
      { chave: 'veiculo', rotulo: 'Veículo (placa)' },
      { chave: 'criadaEm', rotulo: 'Cadastrada em', tipo: 'data', editavel: false },
    ] }],
  },

  /* ---------------------------- Operações ---------------------------- */
  'agrosphere.op.coordenacoes': {
    nome: 'coordenação', titulo: (r) => t(r, 'nome'), subtitulo: (r) => `${t(r, 'localizacao')}/${t(r, 'uf')}`, excluivel: true,
    secoes: [{ titulo: 'Coordenação', campos: [
      { chave: 'nome', rotulo: 'Nome', obrigatorio: true },
      { chave: 'coordenador', rotulo: 'Coordenador' },
      { chave: 'telefone', rotulo: 'Telefone', tipo: 'telefone', copiavel: true },
      { chave: 'localizacao', rotulo: 'Cidade' },
      { chave: 'uf', rotulo: 'UF', tipo: 'uf' },
    ] }],
  },
  'agrosphere.op.supervisoes': {
    nome: 'supervisão', titulo: (r) => t(r, 'nome'), subtitulo: (r) => t(r, 'coordenacaoNome'), excluivel: true,
    secoes: [{ titulo: 'Supervisão', campos: [
      { chave: 'nome', rotulo: 'Nome', obrigatorio: true },
      { chave: 'supervisor', rotulo: 'Supervisor' },
      { chave: 'coordenacaoNome', rotulo: 'Coordenação', editavel: false },
      { chave: 'totalLocais', rotulo: 'Locais', tipo: 'numero', editavel: false },
    ] }],
  },
  'agrosphere.op.vinculos': {
    nome: 'vínculo de filial', titulo: (r) => `${t(r, 'cidade')}/${t(r, 'uf')}`, subtitulo: (r) => t(r, 'supervisaoNome'), excluivel: true,
    secoes: [{ titulo: 'Vínculo', campos: [
      { chave: 'cidade', rotulo: 'Cidade', obrigatorio: true },
      { chave: 'uf', rotulo: 'UF', tipo: 'uf' },
      { chave: 'tipoLocal', rotulo: 'Tipo de local' },
      { chave: 'supervisaoNome', rotulo: 'Supervisão', editavel: false },
      { chave: 'coordenacaoNome', rotulo: 'Coordenação', editavel: false },
    ] }],
  },
  'agrosphere.op.locais': {
    nome: 'local de serviço', titulo: (r) => t(r, 'nome'), subtitulo: (r) => `${t(r, 'tipo')} · ${t(r, 'localizacao')}/${t(r, 'uf')}`, excluivel: true,
    secoes: [{ titulo: 'Local', campos: [
      { chave: 'nome', rotulo: 'Nome', obrigatorio: true },
      { chave: 'tipo', rotulo: 'Tipo' },
      { chave: 'telefone', rotulo: 'Telefone', tipo: 'telefone', copiavel: true },
      { chave: 'localizacao', rotulo: 'Cidade' },
      { chave: 'uf', rotulo: 'UF', tipo: 'uf' },
      { chave: 'distanciaMaximaKm', rotulo: 'Distância máxima (km)', tipo: 'numero', min: 0, max: 2000 },
      { chave: 'supervisaoNome', rotulo: 'Supervisão', editavel: false },
    ] }],
  },
  'agrosphere.op.tipos-local': {
    nome: 'tipo de local', titulo: (r) => t(r, 'nome'), excluivel: true,
    secoes: [{ titulo: 'Tipo de local', campos: [
      { chave: 'nome', rotulo: 'Nome', obrigatorio: true },
      { chave: 'descricao', rotulo: 'Descrição', tipo: 'textarea' },
      { chave: 'requerDistanciaMaxima', rotulo: 'Exige distância máxima', ...SN },
    ] }],
  },
  'agrosphere.op.tipos-arquivo': {
    nome: 'tipo de arquivo', titulo: (r) => t(r, 'nome'), excluivel: true,
    secoes: [{ titulo: 'Arquivo', campos: [
      { chave: 'nome', rotulo: 'Nome', obrigatorio: true },
      { chave: 'quemPodeEnviar', rotulo: 'Quem envia', tipo: 'select', opcoes: ['Cliente / Transportadora', 'Classificador', 'Ambos'] },
      { chave: 'permiteAgendamento', rotulo: 'Permite agendamento', ...SN },
      { chave: 'obrigatorio', rotulo: 'Obrigatório', ...SN },
    ] }],
  },
  'agrosphere.op.tipos-pendencia': {
    nome: 'tipo de pendência', titulo: (r) => t(r, 'descricao'), subtitulo: (r) => t(r, 'categoria'), excluivel: true,
    secoes: [{ titulo: 'Pendência', campos: [
      { chave: 'descricao', rotulo: 'Descrição', obrigatorio: true },
      { chave: 'categoria', rotulo: 'Categoria', tipo: 'select', opcoes: ['Filial', 'Classificadora', 'Logística'] },
      { chave: 'prazoHoras', rotulo: 'Prazo (horas)', tipo: 'numero', min: 1, max: 720 },
    ] }],
  },
  'agrosphere.op.produtos': {
    nome: 'produto', titulo: (r) => t(r, 'nome'), subtitulo: (r) => (r.safra ? `Safra ${t(r, 'safra')}` : 'Sem safra'), excluivel: true,
    secoes: [{ titulo: 'Produto', campos: [
      { chave: 'nome', rotulo: 'Nome', obrigatorio: true },
      { chave: 'safra', rotulo: 'Safra' },
      { chave: 'padrao', rotulo: 'Produto padrão', ...SN },
    ] }],
  },
  'agrosphere.op.tipos-produto': {
    nome: 'tipo de produto', titulo: (r) => t(r, 'nome'), excluivel: true,
    secoes: [{ titulo: 'Tipo de produto', campos: [
      { chave: 'nome', rotulo: 'Nome', obrigatorio: true },
      { chave: 'descricao', rotulo: 'Descrição', tipo: 'textarea' },
      { chave: 'exigeCertificacao', rotulo: 'Exige certificação', ...SN },
    ] }],
  },
  'agrosphere.op.resultados': {
    nome: 'resultado de auditoria', titulo: (r) => t(r, 'nome'), subtitulo: (r) => t(r, 'categoria'), excluivel: true,
    secoes: [{ titulo: 'Resultado', campos: [
      { chave: 'nome', rotulo: 'Nome', obrigatorio: true },
      { chave: 'categoria', rotulo: 'Categoria', tipo: 'select', opcoes: ['Qualidade', 'Operacional', 'Financeira'] },
      { chave: 'precisaValor', rotulo: 'Exige valor', ...SN },
    ] }],
  },
  'agrosphere.op.sementes': {
    nome: 'semente restritiva', titulo: (r) => t(r, 'nome'), subtitulo: (r) => t(r, 'nomeCientifico') || t(r, 'classe'), selo: 'ativo', excluivel: true,
    secoes: [{ titulo: 'Semente', campos: [
      { chave: 'nome', rotulo: 'Nome', obrigatorio: true },
      { chave: 'nomeCientifico', rotulo: 'Nome científico' },
      { chave: 'aliasPopular', rotulo: 'Nome popular' },
      { chave: 'classe', rotulo: 'Classe', tipo: 'select', opcoes: ['Capim daninho', 'Praga quarentenária', 'Infestante', 'Contaminante', 'Não classificada'] },
      { chave: 'risco', rotulo: 'Risco', tipo: 'select', opcoes: ['Alto', 'Médio', 'Baixo', 'Informativo'] },
      { chave: 'ativo', rotulo: 'Ativa', ...SN },
      { chave: 'ocorrencias', rotulo: 'Ocorrências', tipo: 'numero', editavel: false },
    ] }],
  },
  'agrosphere.op.servicos': {
    nome: 'serviço técnico', titulo: (r) => t(r, 'nome'), subtitulo: (r) => `${t(r, 'tipo')} · ${t(r, 'fase')}`, selo: 'ativo', excluivel: true,
    secoes: [{ titulo: 'Serviço', campos: [
      { chave: 'nome', rotulo: 'Nome', obrigatorio: true },
      { chave: 'tipo', rotulo: 'Tipo', tipo: 'select', opcoes: ['Classificação', 'Laboratório', 'Documentação', 'Monitoramento', 'Regularização'] },
      { chave: 'fase', rotulo: 'Fase', tipo: 'select', opcoes: ['Entrada', 'FOB', 'Saída', 'Geral'] },
      { chave: 'unidadeCobranca', rotulo: 'Cobrança', tipo: 'select', opcoes: ['Por carga', 'Por laudo', 'Por diária', 'Fixo'] },
      { chave: 'exigeValor', rotulo: 'Exige valor', ...SN },
      { chave: 'ativo', rotulo: 'Ativo', ...SN },
    ] }],
  },
};

/* ------------------------------------------------------------------ */
/* Valores: leitura, exibição e validação                              */
/* ------------------------------------------------------------------ */

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function exibirValor(campo: CampoFicha, valor: unknown): string {
  if (valor === undefined || valor === null || valor === '') return '—';
  switch (campo.tipo) {
    case 'booleano': return valor ? 'Sim' : 'Não';
    case 'moeda': return moeda.format(Number(valor));
    case 'numero': return Number(valor).toLocaleString('pt-BR');
    case 'data': {
      const texto = String(valor);
      const data = /^\d{4}-\d{2}-\d{2}$/.test(texto) ? new Date(`${texto}T12:00:00`) : new Date(texto);
      return Number.isNaN(data.getTime()) ? texto : data.toLocaleDateString('pt-BR');
    }
    default: return String(valor);
  }
}

/** Valor do registro no formato do campo de edição. */
export function paraEdicao(campo: CampoFicha, valor: unknown): string | boolean {
  if (campo.tipo === 'booleano') return Boolean(valor);
  if (valor === undefined || valor === null) return '';
  if (campo.tipo === 'moeda') return Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (campo.tipo === 'data') return String(valor).slice(0, 10);
  return String(valor);
}

function numeroBr(texto: string): number {
  const limpo = texto.replace(/[R$\s]/g, '');
  const normalizado = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo;
  return Number(normalizado);
}

/** Converte e valida o que foi digitado. Devolve o valor ou uma mensagem de erro. */
export function lerEdicao(campo: CampoFicha, entrada: string | boolean, registro: Record<string, unknown>): { valor: unknown } | { erro: string } {
  if (campo.tipo === 'booleano') return { valor: Boolean(entrada) };
  const texto = String(entrada).trim();
  if (!texto) {
    if (campo.obrigatorio) return { erro: `${campo.rotulo} é obrigatório.` };
    return { valor: campo.tipo === 'numero' || campo.tipo === 'moeda' ? 0 : '' };
  }
  switch (campo.tipo) {
    case 'email':
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(texto) ? { valor: texto.toLowerCase() } : { erro: 'E-mail inválido.' };
    case 'cnpj':
      return isValidCnpj(texto) ? { valor: texto } : { erro: 'CNPJ inválido. Confira os 14 dígitos.' };
    case 'cpf':
      return isValidCpf(texto) ? { valor: texto } : { erro: 'CPF inválido. Confira os 11 dígitos.' };
    case 'documento': {
      const tipoDoc = registro.tipoDocumento === 'CNPJ' ? 'CNPJ' : 'CPF';
      const ok = tipoDoc === 'CNPJ' ? isValidCnpj(texto) : isValidCpf(texto);
      return ok ? { valor: texto } : { erro: `${tipoDoc} inválido.` };
    }
    case 'telefone':
      return onlyDigits(texto).length >= 10 ? { valor: texto } : { erro: 'Telefone com DDD, ex.: (66) 99999-0000.' };
    case 'numero': case 'moeda': {
      const n = numeroBr(texto);
      if (!Number.isFinite(n)) return { erro: 'Número inválido.' };
      if (campo.min !== undefined && n < campo.min) return { erro: `Mínimo ${campo.min}.` };
      if (campo.max !== undefined && n > campo.max) return { erro: `Máximo ${campo.max}.` };
      return { valor: campo.tipo === 'numero' && Number.isInteger(campo.min ?? 0) ? Math.round(n * 100) / 100 : n };
    }
    case 'uf':
      return (UFS as readonly string[]).includes(texto.toUpperCase()) ? { valor: texto.toUpperCase() } : { erro: 'UF inválida.' };
    case 'select':
      return campo.opcoes?.includes(texto) ? { valor: texto } : { erro: 'Escolha uma opção da lista.' };
    default:
      return texto.length > 300 ? { erro: 'Texto longo demais.' } : { valor: texto };
  }
}
