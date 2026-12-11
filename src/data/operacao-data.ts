/* -------------------------------------------------------------
 * OPERAÇÃO — Locais, Integra, Produtores, Produtos, Transportes
 * Base fiel às telas do sistema IT'S AgroService
 * ------------------------------------------------------------- */

export interface CoordenacaoRecord {
  id: string;
  nome: string;
  coordenador: string;
  telefone: string;
  localizacao: string;
  uf: string;
}

export interface SupervisaoRecord {
  id: string;
  nome: string;
  supervisor: string;
  coordenacaoId: string;
  coordenacaoNome: string;
  totalLocais: number;
}

export interface VinculoRecord {
  id: string;
  cidade: string;
  uf: string;
  tipoLocal: string;
  supervisaoId: string;
  supervisaoNome: string;
  coordenacaoNome: string;
}

export interface TipoLocalRecord {
  id: string;
  nome: string;
  requerDistanciaMaxima: boolean;
  descricao: string;
}

export interface LocalServicoRecord {
  id: string;
  nome: string;
  telefone: string;
  tipo: string;
  localizacao: string;
  uf: string;
  distanciaMaximaKm: number;
  supervisaoNome: string;
}

export interface TipoArquivoIntegraRecord {
  id: string;
  nome: string;
  quemPodeEnviar: 'Cliente / Transportadora' | 'Classificador' | 'Ambos';
  permiteAgendamento: boolean;
  obrigatorio: boolean;
}

export interface TipoPendenciaIntegraRecord {
  id: string;
  descricao: string;
  categoria: 'Filial' | 'Classificadora' | 'Logística';
  prazoHoras: number;
}

export interface ProdutorRecord {
  id: string;
  documento: string;
  tipoDocumento: 'CPF' | 'CNPJ';
  nome: string;
  telefone: string;
  cidade: string;
  uf: string;
  ativo: boolean;
}

export interface ProdutoRecord {
  id: string;
  nome: string;
  tipoId: string | null;
  safra?: string;
  padrao: boolean;
}

export interface TipoProdutoRecord {
  id: string;
  nome: string;
  descricao: string;
  exigeCertificacao: boolean;
}

export interface TransportadoraRecord {
  id: string;
  nome: string;
  cnpj: string;
  contato: string;
  telefone: string;
  telefoneContato: string;
  regiao: string;
  status: 'Ativa' | 'Inativa';
}

export interface ResultadoAuditoriaRecord {
  id: string;
  nome: string;
  precisaValor: boolean;
  categoria: 'Qualidade' | 'Operacional' | 'Financeira';
}

export type ClasseSemente = 'Capim daninho' | 'Praga quarentenária' | 'Infestante' | 'Contaminante' | 'Não classificada';
export type RiscoSemente = 'Alto' | 'Médio' | 'Baixo' | 'Informativo';

export interface SementeRestritivaRecord {
  id: string;
  nome: string;
  nomeCientifico?: string;
  aliasPopular?: string;
  classe: ClasseSemente;
  risco: RiscoSemente;
  ativo: boolean;
  ocorrencias: number;
}

export type TipoServico = 'Classificação' | 'Laboratório' | 'Documentação' | 'Monitoramento' | 'Regularização';
export type FaseServico = 'Entrada' | 'FOB' | 'Saída' | 'Geral';

export interface ServicoRecord {
  id: string;
  nome: string;
  tipo: TipoServico;
  fase: FaseServico;
  exigeValor: boolean;
  unidadeCobranca: 'Por carga' | 'Por laudo' | 'Por diária' | 'Fixo';
  ativo: boolean;
}

export interface TagPedagioRecord {
  id: string;
  numero: string;
  status: 'Disponível' | 'Vinculada' | 'Bloqueada';
  transportadora?: string;
  veiculo?: string;
  criadaEm: string;
}

/* ----------------------- SEEDS ----------------------- */

export const INITIAL_COORDENACOES: CoordenacaoRecord[] = [
  { id: 'co1', nome: 'CIP', coordenador: 'Wellington Donisete de Sousa', telefone: '(66) 9214-9479', localizacao: 'MT - Sorriso', uf: 'MT' },
  { id: 'co2', nome: 'CM', coordenador: 'Mateus Victor Antunes Gomes da Silva', telefone: '(42) 9115-6468', localizacao: 'MT - Sorriso', uf: 'MT' },
  { id: 'co3', nome: 'COMERCIAL', coordenador: 'Ed Carlos Geronimo de Souza', telefone: '(66) 9670-2300', localizacao: 'MT - Sorriso', uf: 'MT' },
  { id: 'co4', nome: 'DIVERGENCIAS', coordenador: 'Wellington Donisete de Sousa', telefone: '(66) 9214-9479', localizacao: 'MT - Sorriso', uf: 'MT' },
  { id: 'co5', nome: 'FOB MGO', coordenador: 'Marcelo Gallo', telefone: '(67) 9107-2222', localizacao: 'MG - Araguari', uf: 'MG' },
  { id: 'co6', nome: 'FOB MS', coordenador: 'Marcelo Gallo', telefone: '(42) 8836-7897', localizacao: 'MT - Sorriso', uf: 'MT' },
  { id: 'co7', nome: 'FOB MT1', coordenador: 'Marcos Antonio Oliveira Santos', telefone: '(66) 9932-9748', localizacao: 'MT - Sorriso', uf: 'MT' },
  { id: 'co8', nome: 'FOB MT2', coordenador: 'Mateus Victor Antunes Gomes da Silva', telefone: '(78) 8940-38', localizacao: 'MT - Sorriso', uf: 'MT' },
  { id: 'co9', nome: 'FOB MT3', coordenador: 'Douglas da Cunha Malveira', telefone: '(66) 9916-3473', localizacao: 'MT - Sorriso', uf: 'MT' },
  { id: 'co10', nome: 'FOB PR NORTE', coordenador: 'Marcelo Gallo', telefone: '(42) 8836-7897', localizacao: 'MT - Sorriso', uf: 'MT' },
];

export const INITIAL_SUPERVISOES: SupervisaoRecord[] = [
  { id: 'su1', nome: 'AGUA BOA MT', supervisor: 'Mateus Victor Antunes Gomes da Silva', coordenacaoId: 'co7', coordenacaoNome: 'FOB MT3', totalLocais: 12 },
  { id: 'su2', nome: 'ALTA FLORESTA MT', supervisor: 'Marcos Antonio Oliveira Santos', coordenacaoId: 'co7', coordenacaoNome: 'FOB MT1', totalLocais: 8 },
  { id: 'su3', nome: 'CAMPO NOVO DO PARECIS MT', supervisor: 'Douglas da Cunha Malveira', coordenacaoId: 'co8', coordenacaoNome: 'FOB MT2', totalLocais: 15 },
  { id: 'su4', nome: 'CAMPOS DE JULIO MT', supervisor: 'Douglas da Cunha Malveira', coordenacaoId: 'co8', coordenacaoNome: 'FOB MT2', totalLocais: 6 },
  { id: 'su5', nome: 'CANOAS RS', supervisor: 'Marcelo Gallo', coordenacaoId: 'co10', coordenacaoNome: 'FOB RS', totalLocais: 4 },
  { id: 'su6', nome: 'CASCAVEL PR', supervisor: 'Carlos Ney Brinkmann Junior', coordenacaoId: 'co10', coordenacaoNome: 'FOB PR SUL', totalLocais: 11 },
  { id: 'su7', nome: 'CIP', supervisor: 'Wellington Donisete de Sousa', coordenacaoId: 'co1', coordenacaoNome: 'CIP', totalLocais: 3 },
  { id: 'su8', nome: 'CM - DOURADOS', supervisor: 'Petruccio Coronel Borca', coordenacaoId: 'co2', coordenacaoNome: 'CM', totalLocais: 5 },
  { id: 'su9', nome: 'CM - NOVA MUTUM', supervisor: 'Mateus Victor Antunes Gomes da Silva', coordenacaoId: 'co2', coordenacaoNome: 'CM', totalLocais: 9 },
  { id: 'su10', nome: 'CM - RIO VERDE', supervisor: 'Mateus Victor Antunes Gomes da Silva', coordenacaoId: 'co2', coordenacaoNome: 'CM', totalLocais: 7 },
  { id: 'su11', nome: 'RIO VERDE GO', supervisor: 'Mateus Victor Antunes Gomes da Silva', coordenacaoId: 'co5', coordenacaoNome: 'FOB MGO', totalLocais: 22 },
  { id: 'su12', nome: 'SAO GABRIEL DO OESTE MS', supervisor: 'Marcelo Gallo', coordenacaoId: 'co6', coordenacaoNome: 'FOB MS', totalLocais: 6 },
];

export const INITIAL_VINCULOS: VinculoRecord[] = [
  { id: 'v1', cidade: 'BRASÍLIA - DF', uf: 'DF', tipoLocal: 'Armazém / Silo', supervisaoId: 'su11', supervisaoNome: 'RIO VERDE GO', coordenacaoNome: 'FOB MGO' },
  { id: 'v2', cidade: 'CHAPADÃO DO CÉU - GO', uf: 'GO', tipoLocal: 'Armazém / Silo', supervisaoId: 'su12', supervisaoNome: 'SAO GABRIEL DO OESTE MS', coordenacaoNome: 'FOB MS' },
  { id: 'v3', cidade: 'CHAPADÃO DO CÉU - GO', uf: 'GO', tipoLocal: 'Fazenda', supervisaoId: 'su12', supervisaoNome: 'SAO GABRIEL DO OESTE MS', coordenacaoNome: 'FOB MS' },
  { id: 'v4', cidade: 'CRISTALINA - GO', uf: 'GO', tipoLocal: 'Armazém / Silo', supervisaoId: 'su12', supervisaoNome: 'SAO GABRIEL DO OESTE MS', coordenacaoNome: 'FOB MS' },
  { id: 'v5', cidade: 'ITUMBIARA - GO', uf: 'GO', tipoLocal: 'Transbordo - Terminal', supervisaoId: 'su11', supervisaoNome: 'RIO VERDE GO', coordenacaoNome: 'FOB MGO' },
  { id: 'v6', cidade: 'JATAI - GO', uf: 'GO', tipoLocal: 'Armazém / Silo', supervisaoId: 'su11', supervisaoNome: 'RIO VERDE GO', coordenacaoNome: 'FOB MGO' },
  { id: 'v7', cidade: 'JATAI - GO', uf: 'GO', tipoLocal: 'Fazenda', supervisaoId: 'su11', supervisaoNome: 'RIO VERDE GO', coordenacaoNome: 'FOB MGO' },
  { id: 'v8', cidade: 'MINEIROS - GO', uf: 'GO', tipoLocal: 'Armazém / Silo', supervisaoId: 'su11', supervisaoNome: 'RIO VERDE GO', coordenacaoNome: 'FOB MGO' },
  { id: 'v9', cidade: 'MONTIVIDIU - GO', uf: 'GO', tipoLocal: 'Armazém / Silo', supervisaoId: 'su11', supervisaoNome: 'RIO VERDE GO', coordenacaoNome: 'FOB MGO' },
  { id: 'v10', cidade: 'MONTIVIDIU - GO', uf: 'GO', tipoLocal: 'Fazenda', supervisaoId: 'su11', supervisaoNome: 'RIO VERDE GO', coordenacaoNome: 'FOB MGO' },
  { id: 'v11', cidade: 'NOVA MUTUM - MT', uf: 'MT', tipoLocal: 'Fazenda', supervisaoId: 'su3', supervisaoNome: 'CAMPO NOVO DO PARECIS MT', coordenacaoNome: 'FOB MT2' },
  { id: 'v12', cidade: 'NOVA MUTUM - MT', uf: 'MT', tipoLocal: 'Armazém / Silo', supervisaoId: 'su9', supervisaoNome: 'CM - NOVA MUTUM', coordenacaoNome: 'CM' },
  { id: 'v13', cidade: 'ITIQUIRA - MT', uf: 'MT', tipoLocal: 'Transbordo - Terminal', supervisaoId: 'su3', supervisaoNome: 'CAMPO NOVO DO PARECIS MT', coordenacaoNome: 'FOB MT2' },
];

export const INITIAL_TIPOS_LOCAL: TipoLocalRecord[] = [
  { id: 'tl1', nome: 'Armazém / Silo', requerDistanciaMaxima: true, descricao: 'Unidades de recebimento e armazenagem de grãos' },
  { id: 'tl2', nome: 'Barraca', requerDistanciaMaxima: false, descricao: 'Posto provisório de inspeção na fazenda' },
  { id: 'tl3', nome: 'Fazenda', requerDistanciaMaxima: false, descricao: 'Origem da safra na propriedade rural' },
  { id: 'tl4', nome: 'Transbordo - Terminal', requerDistanciaMaxima: true, descricao: 'Terminal de transferência ferroviária ou rodoviária' },
  { id: 'tl5', nome: 'Troca de Nota', requerDistanciaMaxima: false, descricao: 'Ponto de troca de documentação fiscal' },
];

export const INITIAL_LOCAIS_SERVICO: LocalServicoRecord[] = [
  { id: 'ls1', nome: '3B ARMAZENS GERAIS', telefone: '(66) 3544-1200', tipo: 'Armazém / Silo', localizacao: 'MT - CHAPADÃO DO CÉU', uf: 'MT', distanciaMaximaKm: 120, supervisaoNome: 'SAO GABRIEL DO OESTE MS' },
  { id: 'ls2', nome: '3P E FILHOS', telefone: '(65) 9988-2211', tipo: 'Fazenda', localizacao: 'MT - NOVA MUTUM', uf: 'MT', distanciaMaximaKm: 0, supervisaoNome: 'CM - NOVA MUTUM' },
  { id: 'ls3', nome: 'A ZUCONELLI ARMAZENS GERAIS', telefone: '(64) 3614-7788', tipo: 'Armazém / Silo', localizacao: 'GO - ITUMBIARA', uf: 'GO', distanciaMaximaKm: 90, supervisaoNome: 'RIO VERDE GO' },
  { id: 'ls4', nome: 'A&R AGROPECUARIA', telefone: '(67) 3291-5566', tipo: 'Fazenda', localizacao: 'MS - DOURADOS', uf: 'MS', distanciaMaximaKm: 0, supervisaoNome: 'CM - DOURADOS' },
  { id: 'ls5', nome: 'ADM DO BRASIL - CAMPO VERDE', telefone: '(66) 3371-1444', tipo: 'Transbordo - Terminal', localizacao: 'MT - CAMPO VERDE', uf: 'MT', distanciaMaximaKm: 200, supervisaoNome: 'FOB MT2' },
];

export const INITIAL_TIPOS_ARQUIVO: TipoArquivoIntegraRecord[] = [
  { id: 'ta1', nome: 'Adiantamento', quemPodeEnviar: 'Cliente / Transportadora', permiteAgendamento: false, obrigatorio: false },
  { id: 'ta2', nome: 'AGENDAMENTO', quemPodeEnviar: 'Cliente / Transportadora', permiteAgendamento: true, obrigatorio: false },
  { id: 'ta3', nome: 'Cartão Repom', quemPodeEnviar: 'Classificador', permiteAgendamento: false, obrigatorio: true },
  { id: 'ta4', nome: 'Contrato', quemPodeEnviar: 'Cliente / Transportadora', permiteAgendamento: false, obrigatorio: false },
  { id: 'ta5', nome: 'CT-e', quemPodeEnviar: 'Cliente / Transportadora', permiteAgendamento: false, obrigatorio: true },
  { id: 'ta6', nome: 'Declaração', quemPodeEnviar: 'Cliente / Transportadora', permiteAgendamento: false, obrigatorio: false },
  { id: 'ta7', nome: 'Documentos do caminhão', quemPodeEnviar: 'Classificador', permiteAgendamento: false, obrigatorio: true },
  { id: 'ta8', nome: 'Documentos do motorista', quemPodeEnviar: 'Classificador', permiteAgendamento: false, obrigatorio: true },
  { id: 'ta9', nome: 'Laudo de Classificação', quemPodeEnviar: 'Classificador', permiteAgendamento: false, obrigatorio: true },
];

export const INITIAL_TIPOS_PENDENCIA: TipoPendenciaIntegraRecord[] = [
  { id: 'tp1', descricao: 'Aguardando - Arquivo Xml', categoria: 'Filial', prazoHoras: 24 },
  { id: 'tp2', descricao: 'Aguardando - Carta De Correção', categoria: 'Filial', prazoHoras: 48 },
  { id: 'tp3', descricao: 'Aguardando - Documentos', categoria: 'Classificadora', prazoHoras: 24 },
  { id: 'tp4', descricao: 'Aguardando - Documentos ilegíveis', categoria: 'Classificadora', prazoHoras: 12 },
  { id: 'tp5', descricao: 'Aguardando - Laudo De Classificação', categoria: 'Classificadora', prazoHoras: 48 },
  { id: 'tp6', descricao: 'Aguardando - Ordem De Carregamento', categoria: 'Logística', prazoHoras: 24 },
  { id: 'tp7', descricao: 'Aguardando - Ticket De Pesagem', categoria: 'Logística', prazoHoras: 24 },
  { id: 'tp8', descricao: 'Aguardando Ajuste Logística Verificando', categoria: 'Logística', prazoHoras: 72 },
  { id: 'tp9', descricao: 'Aguardando NF Para Desdobro', categoria: 'Filial', prazoHoras: 48 },
  { id: 'tp10', descricao: 'Aguardando Notas De Retorno', categoria: 'Filial', prazoHoras: 48 },
];

export const INITIAL_PRODUTORES: ProdutorRecord[] = [
  { id: 'p1', documento: '034.558.421-00', tipoDocumento: 'CPF', nome: 'ADELAR BERTON DE DEUS', telefone: '(43) 99900-1122', cidade: 'LONDRINA', uf: 'PR', ativo: true },
  { id: 'p2', documento: '372.766.889-06', tipoDocumento: 'CNPJ', nome: 'JARDEL WIANES DOS REIS SANTOS', telefone: '(44) 99841-2200', cidade: 'MARINGÁ', uf: 'PR', ativo: true },
  { id: 'p3', documento: '376.723.589-99', tipoDocumento: 'CNPJ', nome: 'NELIO ROCHA ARAUJO', telefone: '(67) 99241-5566', cidade: 'DOURADOS', uf: 'MS', ativo: true },
  { id: 'p4', documento: '377.259.568-11', tipoDocumento: 'CNPJ', nome: 'VACILANA FURLANETTO PEREIRA', telefone: '(65) 99611-7788', cidade: 'NOVA MUTUM', uf: 'MT', ativo: true },
  { id: 'p5', documento: '378.599.709-22', tipoDocumento: 'CNPJ', nome: 'HDS ARMAZENS GERAIS LTDA', telefone: '(66) 3544-1200', cidade: 'CHAPADÃO DO CÉU', uf: 'MT', ativo: true },
  { id: 'p6', documento: '378.662.676-33', tipoDocumento: 'CNPJ', nome: 'ARMAZENS SUPREMA COROMANDEL LTDA', telefone: '(66) 99000-1212', cidade: 'SORRISO', uf: 'MT', ativo: true },
  { id: 'p7', documento: '379.323.988-44', tipoDocumento: 'CNPJ', nome: 'JCS PIASSA AGRONEGOCIOS LTDA', telefone: '(65) 99955-6644', cidade: 'CUIABÁ', uf: 'MT', ativo: true },
];

export const INITIAL_PRODUTOS: ProdutoRecord[] = [
  { id: 'pr1', nome: 'CAROCO DE ALGODÃO', tipoId: 'tp_a', padrao: false },
  { id: 'pr2', nome: 'Feijão', tipoId: 'tp_b', padrao: false },
  { id: 'pr3', nome: 'Feijão mungo preto', tipoId: 'tp_b', padrao: false },
  { id: 'pr4', nome: 'FERTILIZANTE', tipoId: null, padrao: false },
  { id: 'pr5', nome: 'FILLING NUMBER', tipoId: null, padrao: false },
  { id: 'pr6', nome: 'GERGELIN K3', tipoId: null, padrao: false },
  { id: 'pr7', nome: 'MILHETO', tipoId: 'tp_c', padrao: false },
  { id: 'pr8', nome: 'Milho', tipoId: 'tp_c', padrao: false },
  { id: 'pr9', nome: 'Soja', tipoId: 'tp_c', padrao: true },
  { id: 'pr10', nome: 'Sorgo', tipoId: 'tp_c', padrao: false },
];

export const INITIAL_TIPOS_PRODUTO: TipoProdutoRecord[] = [
  { id: 'tp_a', nome: 'CAROCO DE ALGODÃO', descricao: 'Subproduto do beneficiamento de algodão', exigeCertificacao: false },
  { id: 'tp_b', nome: 'Cif não transg Bunge', descricao: 'Comercialização com CIF sem transgenia', exigeCertificacao: true },
  { id: 'tp_c', nome: 'Convencional', descricao: 'Grão convencional sem certificação específica', exigeCertificacao: false },
];

export const INITIAL_TRANSPORTADORAS: TransportadoraRecord[] = [];

export const INITIAL_RESULTADOS_AUDITORIA: ResultadoAuditoriaRecord[] = [
  { id: 'ra1', nome: 'Carga Redirecionada', precisaValor: true, categoria: 'Operacional' },
  { id: 'ra2', nome: 'Carga Refugada', precisaValor: true, categoria: 'Qualidade' },
  { id: 'ra3', nome: 'Desconto', precisaValor: true, categoria: 'Financeira' },
  { id: 'ra4', nome: 'Expurgo', precisaValor: true, categoria: 'Qualidade' },
  { id: 'ra5', nome: 'Frete Retorno', precisaValor: true, categoria: 'Operacional' },
  { id: 'ra6', nome: 'Isento', precisaValor: true, categoria: 'Financeira' },
  { id: 'ra7', nome: 'Liberado Pela Média', precisaValor: true, categoria: 'Qualidade' },
  { id: 'ra8', nome: 'Outros', precisaValor: true, categoria: 'Operacional' },
  { id: 'ra9', nome: 'Produto Padrão', precisaValor: true, categoria: 'Qualidade' },
  { id: 'ra10', nome: 'Repadronizado', precisaValor: true, categoria: 'Qualidade' },
];

export const INITIAL_SEMENTES_RESTRITIVAS: SementeRestritivaRecord[] = [
  { id: 'sr1', nome: 'Capim Carrapicho (Cenchrus Echinatus, Timbeté)', nomeCientifico: 'Cenchrus echinatus', aliasPopular: 'Timbeté', classe: 'Capim daninho', risco: 'Alto', ativo: true, ocorrencias: 14 },
  { id: 'sr2', nome: 'Capim Sudão', nomeCientifico: 'Sorghum sudanense', classe: 'Capim daninho', risco: 'Médio', ativo: true, ocorrencias: 8 },
  { id: 'sr3', nome: 'Carrapicho', aliasPopular: 'Coroa de Frade', classe: 'Infestante', risco: 'Médio', ativo: true, ocorrencias: 22 },
  { id: 'sr4', nome: 'Carrapicho de Carneiro', nomeCientifico: 'Cenchrus incertus', classe: 'Infestante', risco: 'Baixo', ativo: true, ocorrencias: 5 },
  { id: 'sr5', nome: 'Contaminação Cruzada', classe: 'Contaminante', risco: 'Alto', ativo: true, ocorrencias: 3 },
  { id: 'sr6', nome: 'Corda de Viola', nomeCientifico: 'Ipomoea purpurea', classe: 'Infestante', risco: 'Médio', ativo: true, ocorrencias: 11 },
  { id: 'sr7', nome: 'Crotalária', nomeCientifico: 'Crotalaria juncea', classe: 'Infestante', risco: 'Baixo', ativo: true, ocorrencias: 6 },
  { id: 'sr8', nome: 'Fedegoso', nomeCientifico: 'Senna obtusifolia', classe: 'Infestante', risco: 'Médio', ativo: true, ocorrencias: 18 },
  { id: 'sr9', nome: 'Mamona', nomeCientifico: 'Ricinus communis', classe: 'Infestante', risco: 'Alto', ativo: true, ocorrencias: 9 },
  { id: 'sr10', nome: 'Não Informada', classe: 'Não classificada', risco: 'Informativo', ativo: true, ocorrencias: 2 },
];

export const INITIAL_SERVICOS: ServicoRecord[] = [
  { id: 'sv1', nome: 'AFLATOXINA', tipo: 'Laboratório', fase: 'Entrada', exigeValor: true, unidadeCobranca: 'Por laudo', ativo: true },
  { id: 'sv2', nome: 'ARRESTO', tipo: 'Monitoramento', fase: 'Geral', exigeValor: false, unidadeCobranca: 'Fixo', ativo: true },
  { id: 'sv3', nome: 'Classificação Entrada', tipo: 'Classificação', fase: 'Entrada', exigeValor: true, unidadeCobranca: 'Por carga', ativo: true },
  { id: 'sv4', nome: 'CLASSIFICAÇÃO MONITORADA', tipo: 'Monitoramento', fase: 'Entrada', exigeValor: true, unidadeCobranca: 'Por carga', ativo: true },
  { id: 'sv5', nome: 'Classificação FOB', tipo: 'Classificação', fase: 'FOB', exigeValor: true, unidadeCobranca: 'Por carga', ativo: true },
  { id: 'sv6', nome: 'CLASSIFICAÇÃO SAÍDA', tipo: 'Classificação', fase: 'Saída', exigeValor: true, unidadeCobranca: 'Por carga', ativo: true },
  { id: 'sv7', nome: 'COMODATO', tipo: 'Documentação', fase: 'Geral', exigeValor: false, unidadeCobranca: 'Fixo', ativo: true },
  { id: 'sv8', nome: 'DIARIA TECNICA', tipo: 'Monitoramento', fase: 'Geral', exigeValor: true, unidadeCobranca: 'Por diária', ativo: true },
  { id: 'sv9', nome: 'GMO FREE', tipo: 'Laboratório', fase: 'Entrada', exigeValor: true, unidadeCobranca: 'Por laudo', ativo: true },
  { id: 'sv10', nome: 'HARD MONITORING', tipo: 'Monitoramento', fase: 'Geral', exigeValor: true, unidadeCobranca: 'Por carga', ativo: true },
  { id: 'sv11', nome: 'LAUDO FITOSSANITÁRIO', tipo: 'Laboratório', fase: 'Saída', exigeValor: true, unidadeCobranca: 'Por laudo', ativo: true },
  { id: 'sv12', nome: 'REGULARIZAÇÃO MAPA', tipo: 'Regularização', fase: 'Geral', exigeValor: true, unidadeCobranca: 'Fixo', ativo: false },
];

export const INITIAL_TAGS_PEDAGIO: TagPedagioRecord[] = [
  { id: 'tp1', numero: '6900649231', status: 'Vinculada', transportadora: 'TRANSPORTES SORRISO LTDA', veiculo: 'RQZ-4A22', criadaEm: '2026-01-12T10:00:00-03:00' },
  { id: 'tp2', numero: '6900648321', status: 'Vinculada', transportadora: 'BRASFROTA LOGÍSTICA', veiculo: 'GPC-1B80', criadaEm: '2026-01-14T10:00:00-03:00' },
  { id: 'tp3', numero: '6900648359', status: 'Disponível', criadaEm: '2026-02-02T10:00:00-03:00' },
  { id: 'tp4', numero: '6900648375', status: 'Disponível', criadaEm: '2026-02-03T10:00:00-03:00' },
  { id: 'tp5', numero: '6900648377', status: 'Vinculada', transportadora: 'COOPERATIVA RIO VERDE', veiculo: 'QAP-7C11', criadaEm: '2026-02-10T10:00:00-03:00' },
  { id: 'tp6', numero: '6900648383', status: 'Bloqueada', criadaEm: '2026-02-18T10:00:00-03:00' },
  { id: 'tp7', numero: '6900648385', status: 'Disponível', criadaEm: '2026-03-01T10:00:00-03:00' },
  { id: 'tp8', numero: '6900648387', status: 'Disponível', criadaEm: '2026-03-02T10:00:00-03:00' },
  { id: 'tp9', numero: '6900648751', status: 'Disponível', criadaEm: '2026-03-14T10:00:00-03:00' },
  { id: 'tp10', numero: '6900648855', status: 'Disponível', criadaEm: '2026-04-01T10:00:00-03:00' },
];

export const CLASSES_SEMENTE: ClasseSemente[] = ['Capim daninho', 'Praga quarentenária', 'Infestante', 'Contaminante', 'Não classificada'];
export const RISCOS_SEMENTE: RiscoSemente[] = ['Alto', 'Médio', 'Baixo', 'Informativo'];
export const TIPOS_SERVICO: TipoServico[] = ['Classificação', 'Laboratório', 'Documentação', 'Monitoramento', 'Regularização'];
export const FASES_SERVICO: FaseServico[] = ['Entrada', 'FOB', 'Saída', 'Geral'];
export const UNIDADES_COBRANCA = ['Por carga', 'Por laudo', 'Por diária', 'Fixo'] as const;

/* Helpers */
export function isTagValida(numero: string): boolean {
  return /^\d{11}$/.test(numero.replace(/\D/g, ''));
}

export function maskCpf(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 11);
  return d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

export function maskCnpj(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 14);
  return d.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d{1,2})$/, '$1-$2');
}

export function maskPhone(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 10) return d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d{1,4})$/, '$1-$2');
  return d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d{1,4})$/, '$1-$2');
}

export function detectDocType(v: string): 'CPF' | 'CNPJ' {
  return v.replace(/\D/g, '').length > 11 ? 'CNPJ' : 'CPF';
}

export function normalizeDoc(v: string): string {
  return v.replace(/\D/g, '');
}
