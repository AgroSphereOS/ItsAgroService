export interface UsuarioRecord {
  id: string;
  code: string;
  nome: string;
  email: string;
  tipo: 'Administrativo' | 'Cliente' | 'Operacional';
  vinculo: string;
  status: 'Ativo' | 'Inativo' | 'Pendente';
  ultimoAcesso?: string;
}

export interface ClienteRecord {
  id: string;
  code: string;
  razaoSocial: string;
  nomeFantasia?: string;
  nivel: 'Nacional' | 'Regional' | 'Final';
  cnpj: string;
  email: string;
  telefone: string;
  uf: string;
  cidade: string;
  status: 'Ativo' | 'Inativo';
  holdingPai?: string;
}

export interface CargoRecord {
  id: string;
  nome: string;
  coordenador: boolean;
  supervisor: boolean;
  tipo: 'Administrativo' | 'Operacional' | 'Diretoria';
  descricao: string;
  totalFuncionarios: number;
}

export interface FuncionarioRecord {
  id: string;
  code: string;
  nome: string;
  cpf: string;
  cargo: string;
  supervisao: string;
  admissao: string;
  tipoContrato: 'Efetivo' | 'Intermitente' | 'Diarista';
  situacao: 'Ativo' | 'Férias' | 'Desligado';
  dataDesligamento?: string;
}

export interface CategoriaAtivoRecord {
  id: string;
  nome: string;
  totalAtivos: number;
  criticidade: 'Alta' | 'Média' | 'Normal';
  tipo: 'Equipamento' | 'TI & Telecom' | 'Veículos';
}

export interface MarcaAtivoRecord {
  id: string;
  nome: string;
  origem: string;
  totalItens: number;
  categoriaPadrao?: string;
}

export interface BancoRecord {
  id: string;
  numero: string;
  nome: string;
  nomeCompleto: string;
  status: 'Operando' | 'Suspenso';
  contasVinculadas: number;
}

export interface FornecedorRecord {
  id: string;
  nome: string;
  cnpj: string;
  email: string;
  telefone: string;
  categoria: string;
  status: 'Homologado' | 'Em Análise';
  cidade: string;
  uf: string;
}

export interface CategoriaDespesaRecord {
  id: string;
  nome: string;
  descricao: string;
  totalFornecedores: number;
}

export interface TipoDocumentoCaixaRecord {
  id: string;
  nome: string;
  exigeXml: boolean;
  prazoEnvioHoras: number;
  obrigatorioAnexo: boolean;
}

export interface TipoDespesaCaixaRecord {
  id: string;
  nome: string;
  maximoAceito: string;
  categoria: string;
  necessitaAprovacao: boolean;
}

/* -------------------------------------------------------------
 * SEED DATA: Base fiel aos prints do usuário, organizada e limpa
 * ------------------------------------------------------------- */

