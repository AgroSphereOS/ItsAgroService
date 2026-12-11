/**
 * Validação de documentos e identificadores únicos.
 *
 * CNPJ e CPF são identificadores únicos por lei. Impedir duplicidade evita
 * que o mesmo cliente ou fornecedor entre duas vezes no cadastro e gere
 * divergência nos indicadores financeiros.
 */

/** Remove máscara e devolve apenas os dígitos. */
export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function formatCnpj(value: string): string {
  const digits = onlyDigits(value).slice(0, 14);
  return digits
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d{1,2})$/, '$1-$2');
}

export function formatCpf(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  return digits
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

/** Aplica a máscara adequada conforme a quantidade de dígitos informada. */
export function formatDocument(value: string): string {
  const digits = onlyDigits(value);
  return digits.length > 11 ? formatCnpj(digits) : formatCpf(digits);
}

export function isValidCpf(value: string): boolean {
  const digits = onlyDigits(value);
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;
  const numbers = digits.split('').map(Number);
  const check = (length: number) => {
    let sum = 0;
    for (let i = 0; i < length; i += 1) sum += numbers[i] * (length + 1 - i);
    const digit = (sum * 10) % 11;
    return digit === 10 ? 0 : digit;
  };
  return check(9) === numbers[9] && check(10) === numbers[10];
}

export function isValidCnpj(value: string): boolean {
  const digits = onlyDigits(value);
  if (digits.length !== 14 || /^(\d)\1{13}$/.test(digits)) return false;
  const numbers = digits.split('').map(Number);
  const calc = (length: number) => {
    const position = length - 7;
    let sum = 0;
    for (let i = 0; i < length; i += 1) {
      sum += numbers[i] * (i < 4 ? 5 - i : 13 - i);
    }
    void position;
    const digit = sum % 11;
    return digit < 2 ? 0 : 11 - digit;
  };
  return calc(12) === numbers[12] && calc(13) === numbers[13];
}

export function isValidDocument(value: string): boolean {
  const digits = onlyDigits(value);
  return digits.length === 11 ? isValidCpf(digits) : isValidCnpj(digits);
}

export interface DuplicateCheckInput<T> {
  /** Lista de registros existentes. */
  items: readonly T[];
  /** Campo onde o documento está armazenado. */
  field: keyof T;
  /** Valor informado no formulário. */
  value: string;
  /** Rótulo do campo para a mensagem de erro. */
  label?: string;
}

/**
 * Retorna uma mensagem de erro quando o documento já existe, ignorando
 * diferenças de máscara. Devolve `null` quando não há duplicidade.
 */
export function findDuplicateDocument<T>({ items, field, value, label = 'documento' }: DuplicateCheckInput<T>): string | null {
  const digits = onlyDigits(value);
  if (!digits) return null;
  const found = items.find((item) => onlyDigits(String(item[field] ?? '')) === digits);
  if (!found) return null;
  const registro = found as Record<string, unknown>;
  const identified = String(registro.razaoSocial ?? registro.nome ?? registro.identificacao ?? 'registro existente');
  return `Este ${label} j\u00e1 est\u00e1 cadastrado em "${identified}".`;
}
