import type {
  BancoRecord, CargoRecord, CategoriaAtivoRecord, ClienteRecord,
  FornecedorRecord, FuncionarioRecord, MarcaAtivoRecord, UsuarioRecord,
} from './cadastros-data';

type Shape = Record<string, 'string' | 'number' | 'boolean'>;
function hasShape(value: unknown, shape: Shape): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && Object.entries(shape).every(([key, kind]) => {
    const field = (value as Record<string, unknown>)[key];
    return typeof field === kind && (kind !== 'number' || Number.isFinite(field));
  });
}

function collection<T>(guard: (item: unknown) => item is T) {
  return (value: unknown): value is T[] => Array.isArray(value) && value.every(guard);
}

export const isBanks = collection<BancoRecord>((item): item is BancoRecord =>
  hasShape(item, { id: 'string', numero: 'string', nome: 'string', nomeCompleto: 'string', contasVinculadas: 'number' })
  && (item.status === 'Operando' || item.status === 'Suspenso'));

export const isSuppliers = collection<FornecedorRecord>((item): item is FornecedorRecord =>
  hasShape(item, { id: 'string', nome: 'string', cnpj: 'string', email: 'string', telefone: 'string', categoria: 'string', cidade: 'string', uf: 'string' })
  && (item.status === 'Homologado' || item.status === 'Em An\u00e1lise'));

export const isRoles = collection<CargoRecord>((item): item is CargoRecord =>
  hasShape(item, { id: 'string', nome: 'string', coordenador: 'boolean', supervisor: 'boolean', descricao: 'string', totalFuncionarios: 'number' })
  && ['Administrativo', 'Operacional', 'Diretoria'].includes(String(item.tipo)));

export const isEmployees = collection<FuncionarioRecord>((item): item is FuncionarioRecord =>
  hasShape(item, { id: 'string', code: 'string', nome: 'string', cpf: 'string', cargo: 'string', supervisao: 'string', admissao: 'string' })
  && ['Efetivo', 'Intermitente', 'Diarista'].includes(String(item.tipoContrato))
  && ['Ativo', 'F\u00e9rias', 'Desligado'].includes(String(item.situacao)));

export const isClients = collection<ClienteRecord>((item): item is ClienteRecord =>
  hasShape(item, { id: 'string', code: 'string', razaoSocial: 'string', cnpj: 'string', email: 'string', telefone: 'string', cidade: 'string', uf: 'string' })
  && ['Nacional', 'Regional', 'Final'].includes(String(item.nivel)) && ['Ativo', 'Inativo'].includes(String(item.status)));

export const isUsers = collection<UsuarioRecord>((item): item is UsuarioRecord =>
  hasShape(item, { id: 'string', code: 'string', nome: 'string', email: 'string', vinculo: 'string' })
  && ['Administrativo', 'Cliente', 'Operacional'].includes(String(item.tipo))
  && ['Ativo', 'Inativo', 'Pendente'].includes(String(item.status)));

export const isAssetCategories = collection<CategoriaAtivoRecord>((item): item is CategoriaAtivoRecord =>
  hasShape(item, { id: 'string', nome: 'string', totalAtivos: 'number' })
  && ['Alta', 'M\u00e9dia', 'Normal'].includes(String(item.criticidade))
  && ['Equipamento', 'TI & Telecom', 'Ve\u00edculos'].includes(String(item.tipo)));

export const isBrands = collection<MarcaAtivoRecord>((item): item is MarcaAtivoRecord =>
  hasShape(item, { id: 'string', nome: 'string', origem: 'string', totalItens: 'number' })
  && (item.categoriaPadrao === undefined || typeof item.categoriaPadrao === 'string'));