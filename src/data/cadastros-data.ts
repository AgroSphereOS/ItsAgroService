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

export const INITIAL_USUARIOS: UsuarioRecord[] = [
  { id: '1', code: '823', nome: 'Ademilson Carvalho da Silva', email: 'ademilson@itsagroservice.com.br', tipo: 'Administrativo', vinculo: 'RIO VERDE GO', status: 'Ativo', ultimoAcesso: 'Hoje às 09:14' },
  { id: '2', code: '761', nome: 'Adriana Martins', email: 'adrianamartinslucio@gmail.com', tipo: 'Administrativo', vinculo: 'PASSO FUNDO RS', status: 'Ativo', ultimoAcesso: 'Hoje às 08:30' },
  { id: '3', code: '108', nome: 'Adriano Faria', email: 'adriano.faria@inpasa.com.br', tipo: 'Cliente', vinculo: 'INPASA AGROINDUSTRIAL S/A - SIDROLANDIA', status: 'Ativo', ultimoAcesso: 'Ontem às 17:42' },
  { id: '4', code: '90', nome: 'Adriano Renato Vieira', email: 'adrianorenato.vieira@adm.com', tipo: 'Cliente', vinculo: 'ADM DO BRASIL LTDA - SANTA MARIA', status: 'Ativo', ultimoAcesso: '06/10/2026' },
  { id: '5', code: '211', nome: 'Aelton Ronny Lima Pereira - BUNGE', email: 'aelton.pereira@bunge.com', tipo: 'Cliente', vinculo: 'BUNGE ALIMENTOS S/A - MT (MT1)', status: 'Ativo', ultimoAcesso: '05/10/2026' },
  { id: '6', code: '335', nome: 'Alan Eduardo Avelino Hochmann - Adm', email: 'alan.hochmann@adm.com', tipo: 'Cliente', vinculo: 'ADM DO BRASIL LTDA-MT', status: 'Ativo', ultimoAcesso: '04/10/2026' },
  { id: '7', code: '220', nome: 'Alana Jussara da Costa Mendonça - BUNGE', email: 'alana.mendonca@bunge.com', tipo: 'Cliente', vinculo: 'BUNGE ALIMENTOS S/A - MT (MT1)', status: 'Ativo', ultimoAcesso: '03/10/2026' },
  { id: '8', code: '116', nome: 'Alexandre Akira', email: 'alexandreakira.taso@adm.com', tipo: 'Cliente', vinculo: 'ADM DO BRASIL LTDA - MS', status: 'Ativo', ultimoAcesso: '02/10/2026' },
  { id: '9', code: '422', nome: 'Alexandre Guimaraes da Silva', email: 'alexandre.silva@bunge.com', tipo: 'Cliente', vinculo: 'BUNGE ALIMENTOS S/A - MS', status: 'Ativo', ultimoAcesso: '01/10/2026' },
  { id: '10', code: '229', nome: 'Alexia Thayna Rodrigues Barbosa', email: 'alexiathayna_rodriguesbarbosa@cargill.com', tipo: 'Cliente', vinculo: 'CARGILL AGRICOLA S A - PONTA GROSSA', status: 'Ativo', ultimoAcesso: '28/09/2026' },
  { id: '11', code: '504', nome: 'Rafael Monteiro', email: 'rafael.monteiro@itsagro.com.br', tipo: 'Administrativo', vinculo: 'MATRIZ - SORRISO MT', status: 'Ativo', ultimoAcesso: 'Agora mesmo' },
  { id: '12', code: '618', nome: 'Lucas Henrique Silveira', email: 'lucas.silveira@itsagroservice.com.br', tipo: 'Operacional', vinculo: 'FOB MT1 - SORRISO', status: 'Ativo', ultimoAcesso: 'Hoje às 11:05' }
];

export const INITIAL_CLIENTES: ClienteRecord[] = [
  // Nacionais
  { id: 'c1', code: '48', razaoSocial: 'ADM DO BRASIL LTDA', nomeFantasia: 'ADM Agro Matriz', nivel: 'Nacional', cnpj: '02.003.402/0009-22', email: 'fiscalizacoes@adm.com', telefone: '(11) 5185-3649', uf: 'MS', cidade: 'CAMPO GRANDE', status: 'Ativo' },
  { id: 'c2', code: '280', razaoSocial: 'AGRICOLA ALVORADA S.A - SORRISO 1029', nomeFantasia: 'Alvorada Sorriso', nivel: 'Nacional', cnpj: '04.854.422/9929-86', email: 'contato@agricolaalvorada.com.br', telefone: '(66) 9996-3574', uf: 'MT', cidade: 'SORRISO', status: 'Ativo' },
  { id: 'c3', code: '303', razaoSocial: 'AGRO PAMPA COMMODITIES LTDA', nomeFantasia: 'Agro Pampa', nivel: 'Nacional', cnpj: '18.099.303/0004-11', email: 'agropampacommodities@outlook.com', telefone: '(44) 9981-4203', uf: 'PR', cidade: 'CASCAVEL', status: 'Ativo' },
  { id: 'c4', code: '294', razaoSocial: 'AGROBASSI INDUSTRIA E COMERCIO DE CEREAIS LTDA', nomeFantasia: 'Agro Bassi', nivel: 'Nacional', cnpj: '39.231.284/0001-62', email: 'acfassessoriacontabilwb@gmail.com', telefone: '(43) 9920-2010', uf: 'PR', cidade: 'WENCESLAU BRAZ', status: 'Ativo' },
  { id: 'c5', code: '306', razaoSocial: 'AGROFIDE TRADING AND FINANCE LTDA', nomeFantasia: 'Agrofide Trading', nivel: 'Nacional', cnpj: '65.434.981/0004-73', email: 'augusto.araujo@agrofide.com.br', telefone: '(11) 9158-8172', uf: 'PA', cidade: 'PARAGOMINAS', status: 'Ativo' },
  { id: 'c6', code: '349', razaoSocial: 'AGROGRÃO PALOTINA LTDA', nomeFantasia: 'Agrogrão Sul', nivel: 'Nacional', cnpj: '60.070.428/0001-20', email: 'fiscal@agrograo.com.br', telefone: '(44) 9 9989-4284', uf: 'PR', cidade: 'PALOTINA', status: 'Ativo' },
  { id: 'c7', code: '227', razaoSocial: 'AGROPECUARIA MAGGI LTDA-CUIABA', nomeFantasia: 'Grupo Amaggi', nivel: 'Nacional', cnpj: '00.315.457/0001-95', email: 'juridicotributario@amaggi.com.br', telefone: '(65) 3645-5000', uf: 'MT', cidade: 'CUIABÁ', status: 'Ativo' },
  { id: 'c8', code: '283', razaoSocial: 'ALD BIOENERGIA DECIOLANDIA SA', nomeFantasia: 'ALD Bioenergia', nivel: 'Nacional', cnpj: '23.887.964/0001-07', email: 'fernando.marques@aldbio.com.br', telefone: '(65) 3329-1281', uf: 'MT', cidade: 'NOVA MARILÂNDIA', status: 'Ativo' },
  
  // Regionais
  { id: 'c9', code: '332', razaoSocial: 'ADM DO BRASIL LTDA - GO', nomeFantasia: 'ADM Regional Goiás', nivel: 'Regional', cnpj: '02.003.402/0045-96', email: 'fiscalizacoes@adm.com', telefone: '(11) 5185-3649', uf: 'GO', cidade: 'RIO VERDE', status: 'Ativo', holdingPai: 'ADM DO BRASIL LTDA' },
  { id: 'c10', code: '346', razaoSocial: 'ADM DO BRASIL LTDA - MG', nomeFantasia: 'ADM Regional Triângulo', nivel: 'Regional', cnpj: '02.003.402/0054-87', email: 'fiscalizacoes@adm.com', telefone: '(11) 5185-3463', uf: 'MG', cidade: 'PATROCÍNIO', status: 'Ativo', holdingPai: 'ADM DO BRASIL LTDA' },
  { id: 'c11', code: '55', razaoSocial: 'ADM DO BRASIL LTDA - MS', nomeFantasia: 'ADM Regional Sul-Mato-Grossense', nivel: 'Regional', cnpj: '02.003.402/0009-22', email: 'fiscalizacoes@adm.com', telefone: '(11) 5185-3649', uf: 'MS', cidade: 'CAMPO GRANDE', status: 'Ativo', holdingPai: 'ADM DO BRASIL LTDA' },
  { id: 'c12', code: '303', razaoSocial: 'ADM DO BRASIL LTDA - RO', nomeFantasia: 'ADM Regional Rondônia', nivel: 'Regional', cnpj: '02.003.402/0113-71', email: 'thecani@terra.com.br', telefone: '(27) 3324-8690', uf: 'RO', cidade: 'VILHENA', status: 'Ativo', holdingPai: 'ADM DO BRASIL LTDA' },
  { id: 'c13', code: '60', razaoSocial: 'ADM DO BRASIL LTDA - SC', nomeFantasia: 'ADM Regional Catarinense', nivel: 'Regional', cnpj: '02.003.402/0046-77', email: 'fiscalizacoes@adm.com', telefone: '(11) 5185-3500', uf: 'SC', cidade: 'JOAÇABA', status: 'Ativo', holdingPai: 'ADM DO BRASIL LTDA' },
  { id: 'c14', code: '57', razaoSocial: 'ADM DO BRASIL LTDA PR', nomeFantasia: 'ADM Regional Paraná', nivel: 'Regional', cnpj: '02.003.402/0072-69', email: 'fiscalizacoes@adm.com', telefone: '(27) 2123-0077', uf: 'PR', cidade: 'MARINGÁ', status: 'Ativo', holdingPai: 'ADM DO BRASIL LTDA' },
  
  // Finais / Unidades Operacionais
  { id: 'c15', code: '54', razaoSocial: 'ADM DO BRASIL LTDA - CAARAPÓ', nomeFantasia: 'ADM Armazém Caarapó', nivel: 'Final', cnpj: '02.003.402/0012-28', email: 'fiscalizacoes@adm.com', telefone: '(11) 5185-3649', uf: 'MS', cidade: 'CAARAPÓ', status: 'Ativo', holdingPai: 'ADM DO BRASIL LTDA - MS' },
  { id: 'c16', code: '598', razaoSocial: 'ADM DO BRASIL LTDA - CAMPO VERDE', nomeFantasia: 'ADM Terminal Campo Verde', nivel: 'Final', cnpj: '02.003.402/0020-38', email: 'fiscalizacoes@adm.com', telefone: '(11) 5185-3649', uf: 'MT', cidade: 'CAMPO VERDE', status: 'Ativo', holdingPai: 'ADM DO BRASIL LTDA-MT' },
  { id: 'c17', code: '601', razaoSocial: 'ADM DO BRASIL LTDA - CARAZINHO (1361)', nomeFantasia: 'ADM Silos Carazinho', nivel: 'Final', cnpj: '02.003.402/0063-78', email: 'fiscalizacoes@adm.com', telefone: '(54) 3329-8800', uf: 'MT', cidade: 'PRIMAVERA DO LESTE', status: 'Ativo', holdingPai: 'ADM DO BRASIL LTDA-MT' },
  { id: 'c18', code: '56', razaoSocial: 'ADM DO BRASIL LTDA - CH. DO SUL', nomeFantasia: 'ADM Chapadão', nivel: 'Final', cnpj: '02.003.402/0015-70', email: 'fiscalizacoes@adm.com', telefone: '(11) 5185-3500', uf: 'MS', cidade: 'CHAPADÃO DO SUL', status: 'Ativo', holdingPai: 'ADM DO BRASIL LTDA - MS' },
  { id: 'c19', code: '232', razaoSocial: 'ADM DO BRASIL LTDA - CNP', nomeFantasia: 'ADM Campo Novo', nivel: 'Final', cnpj: '02.003.402/0033-52', email: 'fiscalizacoes@adm.com', telefone: '(11) 5185-3500', uf: 'MT', cidade: 'CAMPO NOVO DO PARECIS', status: 'Ativo', holdingPai: 'ADM DO BRASIL LTDA-MT' },
  { id: 'c20', code: '510', razaoSocial: 'ADM DO BRASIL LTDA - DIAMANTINO', nomeFantasia: 'ADM Terminal Diamantino', nivel: 'Final', cnpj: '02.003.402/0021-19', email: 'fiscalizacoes@adm.com', telefone: '(65) 3371-1444', uf: 'MT', cidade: 'DIAMANTINO', status: 'Ativo', holdingPai: 'ADM DO BRASIL LTDA-MT' }
];

export const INITIAL_CARGOS: CargoRecord[] = [
  { id: 'cg1', nome: 'ASSISTENTE ADMINISTRATIVO', coordenador: false, supervisor: false, tipo: 'Administrativo', descricao: 'Suporte administrativo e controle de notas', totalFuncionarios: 12 },
  { id: 'cg2', nome: 'ASSISTENTE DE T.I', coordenador: false, supervisor: false, tipo: 'Administrativo', descricao: 'Infraestrutura e suporte técnico em campo', totalFuncionarios: 4 },
  { id: 'cg3', nome: 'AUDITOR', coordenador: false, supervisor: false, tipo: 'Operacional', descricao: 'Auditoria de padrões de classificação e pesagem', totalFuncionarios: 6 },
  { id: 'cg4', nome: 'CEO', coordenador: true, supervisor: true, tipo: 'Diretoria', descricao: 'Direção executiva e governança institucional', totalFuncionarios: 1 },
  { id: 'cg5', nome: 'CLASSIFICADOR I', coordenador: false, supervisor: false, tipo: 'Operacional', descricao: 'Análise física, umidade e avariados em grãos', totalFuncionarios: 143 },
  { id: 'cg6', nome: 'CLASSIFICADOR II', coordenador: false, supervisor: false, tipo: 'Operacional', descricao: 'Classificador sênior para cargas especiais e exportação', totalFuncionarios: 28 },
  { id: 'cg7', nome: 'CLASSIFICADOR III', coordenador: false, supervisor: false, tipo: 'Operacional', descricao: 'Líder técnico de bancada e amostragem certificada', totalFuncionarios: 14 },
  { id: 'cg8', nome: 'CONTROLLER', coordenador: false, supervisor: false, tipo: 'Administrativo', descricao: 'Gestão contábil e conformidade orçamentária', totalFuncionarios: 2 },
  { id: 'cg9', nome: 'COORDENADOR OPERACIONAL', coordenador: true, supervisor: true, tipo: 'Operacional', descricao: 'Coordenação regional de postos de embarque', totalFuncionarios: 8 },
  { id: 'cg10', nome: 'DIRETOR OPERACIONAL', coordenador: true, supervisor: true, tipo: 'Diretoria', descricao: 'Gestão estratégica de toda a cadeia de inspeções', totalFuncionarios: 1 }
];

export const INITIAL_FUNCIONARIOS: FuncionarioRecord[] = [
  { id: 'f1', code: '1533', nome: 'Adalberto Morais da Silva', cpf: '062.992.632-88', cargo: 'CLASSIFICADOR I', supervisao: 'SINOP MT', admissao: '06/10/2026', tipoContrato: 'Diarista', situacao: 'Ativo' },
  { id: 'f2', code: '1040', nome: 'Adelar Berton de Deus', cpf: '032.423.469-47', cargo: 'CLASSIFICADOR I', supervisao: 'LONDRINA PR', admissao: '15/05/2026', tipoContrato: 'Intermitente', situacao: 'Ativo' },
  { id: 'f3', code: '1509', nome: 'Ademilson Carvalho da Silva', cpf: '054.939.401-08', cargo: 'GERENTE OPERACIONAL', supervisao: 'RIO VERDE GO', admissao: '28/09/2026', tipoContrato: 'Efetivo', situacao: 'Ativo' },
  { id: 'f4', code: '1400', nome: 'Ademir Pereira de Almeida', cpf: '054.593.411-75', cargo: 'CLASSIFICADOR I', supervisao: 'NOVA MUTUM MT', admissao: '03/08/2026', tipoContrato: 'Intermitente', situacao: 'Ativo' },
  { id: 'f5', code: '751', nome: 'Adriana Martins', cpf: '393.189.988-80', cargo: 'CLASSIFICADOR I', supervisao: 'PASSO FUNDO RS', admissao: '06/04/2026', tipoContrato: 'Intermitente', situacao: 'Ativo' },
  { id: 'f6', code: '995', nome: 'Aelson Bassao Silva', cpf: '015.781.991-40', cargo: 'AUDITOR', supervisao: 'NOVA MUTUM MT', admissao: '04/05/2026', tipoContrato: 'Intermitente', situacao: 'Ativo' },
  { id: 'f7', code: '1162', nome: 'Agenor Junior Comel', cpf: '459.194.371-20', cargo: 'COORDENADOR OPERACIONAL', supervisao: 'NOVA MUTUM MT', admissao: '04/05/2026', tipoContrato: 'Intermitente', situacao: 'Ativo' },
  { id: 'f8', code: '1221', nome: 'Aguinel Henrique de Meira', cpf: '996.038.612-00', cargo: 'CLASSIFICADOR I', supervisao: 'SINOP MT', admissao: '22/06/2026', tipoContrato: 'Diarista', situacao: 'Ativo' },
  { id: 'f9', code: '369', nome: 'Alailson Santos da Silva', cpf: '632.631.483-62', cargo: 'CLASSIFICADOR I', supervisao: 'SORRISO MT', admissao: '10/02/2026', tipoContrato: 'Efetivo', situacao: 'Ativo' },
  { id: 'f10', code: '706', nome: 'Alcione Corazza', cpf: '918.878.879-20', cargo: 'CLASSIFICADOR I', supervisao: 'CASCAVEL PR', admissao: '19/03/2026', tipoContrato: 'Efetivo', situacao: 'Ativo' }
];

export const INITIAL_CATEGORIAS_ATIVOS: CategoriaAtivoRecord[] = [
  { id: 'cat1', nome: 'APARELHO DE TESTE', totalAtivos: 18, criticidade: 'Alta', tipo: 'Equipamento' },
  { id: 'cat2', nome: 'AUTOTRANSFORMADOR 1500VA', totalAtivos: 42, criticidade: 'Média', tipo: 'Equipamento' },
  { id: 'cat3', nome: 'BALANÇA SEMI-ANALITICA', totalAtivos: 64, criticidade: 'Alta', tipo: 'Equipamento' },
  { id: 'cat4', nome: 'CALADOR PNEUMÁTICO & MANUAL', totalAtivos: 85, criticidade: 'Alta', tipo: 'Equipamento' },
  { id: 'cat5', nome: 'CAMERA INTERNA WI-FI FULL HD 360', totalAtivos: 110, criticidade: 'Média', tipo: 'TI & Telecom' },
  { id: 'cat6', nome: 'CELULAR CORPORATIVO', totalAtivos: 195, criticidade: 'Normal', tipo: 'TI & Telecom' },
  { id: 'cat7', nome: 'IMPRESSORA 4X4 TÉRMICA', totalAtivos: 52, criticidade: 'Média', tipo: 'TI & Telecom' },
  { id: 'cat8', nome: 'IMPRESSORA DE LAUDO', totalAtivos: 37, criticidade: 'Alta', tipo: 'TI & Telecom' },
  { id: 'cat9', nome: 'INFORMATICA (NOTEBOOKS & MINI-PC)', totalAtivos: 88, criticidade: 'Alta', tipo: 'TI & Telecom' },
  { id: 'cat10', nome: 'KIT DE STARLINK MINI', totalAtivos: 26, criticidade: 'Alta', tipo: 'TI & Telecom' }
];

export const INITIAL_MARCAS_ATIVOS: MarcaAtivoRecord[] = [
  { id: 'm1', nome: 'ADTEK EQUIPAMENTOS', origem: 'Nacional', totalItens: 42, categoriaPadrao: 'Balança Semi-Analítica' },
  { id: 'm2', nome: 'ALFA MARE', origem: 'Nacional', totalItens: 18, categoriaPadrao: 'Aparelho de Teste' },
  { id: 'm3', nome: 'BROTHER LASER', origem: 'Importado', totalItens: 65, categoriaPadrao: 'Impressora de Laudo' },
  { id: 'm4', nome: 'CALLIBRA', origem: 'Nacional', totalItens: 29, categoriaPadrao: 'Balança Semi-Analítica' },
  { id: 'm5', nome: 'CAMERA IM4 IME 360 INTELBRAS', origem: 'Nacional', totalItens: 84, categoriaPadrao: 'Câmera Wi-Fi' },
  { id: 'm6', nome: 'CÂMERA INTELBRAS', origem: 'Nacional', totalItens: 120, categoriaPadrao: 'Câmera Wi-Fi' },
  { id: 'm7', nome: 'CHEVROLET', origem: 'Veículos', totalItens: 31, categoriaPadrao: 'Frota Campo' },
  { id: 'm8', nome: 'COMAG', origem: 'Nacional', totalItens: 14, categoriaPadrao: 'Calador' },
  { id: 'm9', nome: 'EAGRISUL', origem: 'Nacional', totalItens: 37, categoriaPadrao: 'Equipamento' },
  { id: 'm10', nome: 'FIAT', origem: 'Veículos', totalItens: 48, categoriaPadrao: 'Frota Campo' }
];

export const INITIAL_BANCOS: BancoRecord[] = [
  { id: 'b0', numero: '000', nome: 'Nenhum', nomeCompleto: '000 - Nenhum', status: 'Operando', contasVinculadas: 0 },
  { id: 'b1', numero: '001', nome: 'Banco do Brasil S.A.', nomeCompleto: '001 - Banco do Brasil S.A.', status: 'Operando', contasVinculadas: 14 },
  { id: 'b2', numero: '003', nome: 'Banco da Amazônia S.A.', nomeCompleto: '003 - Banco da Amazônia S.A.', status: 'Operando', contasVinculadas: 2 },
  { id: 'b3', numero: '004', nome: 'Banco do Nordeste do Brasil S.A.', nomeCompleto: '004 - Banco do Nordeste do Brasil S.A.', status: 'Operando', contasVinculadas: 1 },
  { id: 'b4', numero: '007', nome: 'Banco Nacional de Desenvolvimento Econômico e Social - BNDES', nomeCompleto: '007 - BNDES', status: 'Operando', contasVinculadas: 1 },
  { id: 'b5', numero: '010', nome: 'Credicoamo Crédito Rural Cooperativa', nomeCompleto: '010 - Credicoamo Crédito Rural Cooperativa', status: 'Operando', contasVinculadas: 8 },
  { id: 'b6', numero: '011', nome: 'Credit Suisse Hedging-Griffo Corretora de Valores S.A.', nomeCompleto: '011 - Credit Suisse', status: 'Operando', contasVinculadas: 1 },
  { id: 'b7', numero: '012', nome: 'Banco Inbursa S.A.', nomeCompleto: '012 - Banco Inbursa S.A.', status: 'Operando', contasVinculadas: 0 },
  { id: 'b8', numero: '014', nome: 'Natixis Brasil S.A. Banco Múltiplo', nomeCompleto: '014 - Natixis Brasil S.A.', status: 'Operando', contasVinculadas: 0 },
  { id: 'b9', numero: '015', nome: 'UBS Brasil Corretora de Câmbio, Títulos e Valores Mobiliários S.A.', nomeCompleto: '015 - UBS Brasil', status: 'Operando', contasVinculadas: 1 }
];

export const INITIAL_FORNECEDORES: FornecedorRecord[] = [
  { id: 'for1', nome: '+ NOVA SAUDE E SEGURANCA DO TRABALHO LTDA', cnpj: '21.418.368/0001-44', email: 'financeiro@maisnovasaude.com.br', telefone: '(49) 3522-0099', categoria: 'MEDICINA E SEG. DO TRABALHO', status: 'Homologado', cidade: 'JOAÇABA', uf: 'SC' },
  { id: 'for2', nome: 'EDUARDO SANTO SOSSO', cnpj: '21.899.954/0001-58', email: 'eduardososso80@gmail.com', telefone: '(43) 9840-8100', categoria: 'LAVA JATO', status: 'Homologado', cidade: 'LONDRINA', uf: 'PR' },
  { id: 'for3', nome: 'SADRAK DOS SANTOS LIMA', cnpj: '24.728.373/0001-41', email: 'sadraksantos.k@gmail.com', telefone: '(63) 9204-6275', categoria: 'HONORÁRIOS CONTÁBEIS', status: 'Homologado', cidade: 'PALMAS', uf: 'TO' },
  { id: 'for4', nome: 'PEDRO BERTALHA JUNIOR', cnpj: '30.196.070/0001-28', email: 'contase@sercomtel.com.br', telefone: '(43) 8408-0880', categoria: 'VEÍCULOS', status: 'Homologado', cidade: 'LONDRINA', uf: 'PR' },
  { id: 'for5', nome: 'ANA CLAUDIA OLIVEIRA DEBRASSI', cnpj: '32.342.721/0001-76', email: 'aninhadebrassi@msn.com', telefone: '(64) 3405-1022', categoria: 'HOSPEDAGEM', status: 'Homologado', cidade: 'RIO VERDE', uf: 'GO' },
  { id: 'for6', nome: 'CARLOS VEIGA', cnpj: '34.735.532/0001-99', email: 'carlosveiga13@yahoo.com.br', telefone: '(44) 9958-3245', categoria: 'HOSPEDAGEM', status: 'Homologado', cidade: 'MARINGÁ', uf: 'PR' },
  { id: 'for7', nome: 'CAROLINA AGUIAR ARAUJO MOTTA', cnpj: '36.435.236/0001-06', email: 'carolina.aguiararaujo95@gmail.com', telefone: '(67) 9656-3913', categoria: 'ADMINISTRATIVO', status: 'Homologado', cidade: 'CAMPO GRANDE', uf: 'MS' },
  { id: 'for8', nome: 'CLEIDILENE DE LAMARE MENDES DOS SANTOS', cnpj: '49.014.918/0001-89', email: 'cleidilene08@hotmail.com', telefone: '(65) 9699-2976', categoria: 'HOSPEDAGEM', status: 'Homologado', cidade: 'CUIABÁ', uf: 'MT' }
];

export const INITIAL_CATEGORIAS_DESPESA: CategoriaDespesaRecord[] = [
  { id: 'cd1', nome: 'ADIANTAMENTO', descricao: 'Adiantamento de viagem e despesas em campo', totalFornecedores: 12 },
  { id: 'cd2', nome: 'ADMINISTRATIVO', descricao: 'Materiais de escritório e serviços administrativos', totalFornecedores: 34 },
  { id: 'cd3', nome: 'ÁGUA E LUZ', descricao: 'Contas de concessionárias em bases operacionais', totalFornecedores: 8 },
  { id: 'cd4', nome: 'ALUGUÉIS', descricao: 'Locação de imóveis e alojamentos de equipes', totalFornecedores: 19 },
  { id: 'cd5', nome: 'AUDITORIA', descricao: 'Consultorias externas e certificadoras', totalFornecedores: 5 },
  { id: 'cd6', nome: 'BANCO', descricao: 'Tarifas e encargos bancários operacionais', totalFornecedores: 10 },
  { id: 'cd7', nome: 'BENS DE PQNO VALOR UNIT.', descricao: 'Ferramental e insumos de amostragem rápida', totalFornecedores: 22 },
  { id: 'cd8', nome: 'BORRACHARIA', descricao: 'Manutenção de pneus da frota de inspeção', totalFornecedores: 41 },
  { id: 'cd9', nome: 'BRINDE', descricao: 'Materiais institucionais para clientes', totalFornecedores: 3 },
  { id: 'cd10', nome: 'COMPRA DE EQUIPAMENTO', descricao: 'Aquisição de aparelhos e balanças laboratoriais', totalFornecedores: 16 }
];

export const INITIAL_TIPOS_DOCUMENTO_CAIXA: TipoDocumentoCaixaRecord[] = [
  { id: 'td1', nome: 'Cupom Fiscal', exigeXml: false, prazoEnvioHoras: 48, obrigatorioAnexo: true },
  { id: 'td2', nome: 'Nota Fiscal', exigeXml: true, prazoEnvioHoras: 24, obrigatorioAnexo: true },
  { id: 'td3', nome: 'Outros', exigeXml: false, prazoEnvioHoras: 72, obrigatorioAnexo: false },
  { id: 'td4', nome: 'Recibo/Comanda', exigeXml: false, prazoEnvioHoras: 24, obrigatorioAnexo: true }
];

export const INITIAL_TIPOS_DESPESAS_CAIXA: TipoDespesaCaixaRecord[] = [
  { id: 'tde1', nome: 'ALIMENTAÇÃO', maximoAceito: 'R$ 85,00 / dia', categoria: 'ALIMENTAÇÃO COLABORADOR', necessitaAprovacao: false },
  { id: 'tde2', nome: 'CAFÉ', maximoAceito: 'R$ 25,00 / dia', categoria: 'ALIMENTAÇÃO COLABORADOR', necessitaAprovacao: false },
  { id: 'tde3', nome: 'COMBUSTÍVEL', maximoAceito: 'Teto do Posto Conveniado', categoria: 'COMBUSTÍVEL', necessitaAprovacao: true },
  { id: 'tde4', nome: 'Diversos/Outros', maximoAceito: 'R$ 150,00 / evento', categoria: 'TAXAS', necessitaAprovacao: true },
  { id: 'tde5', nome: 'HOSPEDAGEM', maximoAceito: 'R$ 220,00 / diária', categoria: 'HOSPEDAGEM', necessitaAprovacao: false },
  { id: 'tde6', nome: 'Lavagem de roupa', maximoAceito: 'R$ 50,00 / semana', categoria: 'HOSPEDAGEM', necessitaAprovacao: false },
  { id: 'tde7', nome: 'LOCAÇÃO DE VEÍCULOS', maximoAceito: 'Conforme Contrato Matriz', categoria: 'LOCAÇÃO DE VEÍCULOS', necessitaAprovacao: true },
  { id: 'tde8', nome: 'Passagem aérea', maximoAceito: 'Orçado via Central', categoria: 'PASSAGEM AÉREA (excluir)', necessitaAprovacao: true },
  { id: 'tde9', nome: 'PEDÁGIO', maximoAceito: 'Comprovante Eletrônico', categoria: 'PEDÁGIO', necessitaAprovacao: false }
];
