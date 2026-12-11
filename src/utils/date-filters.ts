/**
 * Filtro de período para listagens.
 *
 * Aceita os dois formatos já usados pelos cadastros: ISO (`2026-10-06T...`)
 * e data brasileira (`06/10/2026`). Registros sem data interpretável não são
 * removidos do resultado para não esconder dados válidos.
 */

export type PeriodKey = 'all' | 'today' | '7d' | '30d' | '90d' | 'custom';

export const PERIOD_OPTIONS: { key: Exclude<PeriodKey, 'custom'>; label: string }[] = [
  { key: 'all', label: 'Tudo' },
  { key: 'today', label: 'Hoje' },
  { key: '7d', label: 'Últimos 7 dias' },
  { key: '30d', label: 'Últimos 30 dias' },
  { key: '90d', label: 'Últimos 90 dias' },
];

const BR_DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;

export function parseRecordDate(value: unknown): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'number') return new Date(value);
  if (typeof value !== 'string') return null;
  const brasileira = BR_DATE.exec(value.trim());
  if (brasileira) {
    const [, dia, mes, ano] = brasileira;
    return new Date(Number(ano), Number(mes) - 1, Number(dia));
  }
  const data = new Date(value);
  return Number.isNaN(data.getTime()) ? null : data;
}

const inicioDoDia = (data: Date) => new Date(data.getFullYear(), data.getMonth(), data.getDate());
const fimDoDia = (data: Date) => new Date(data.getFullYear(), data.getMonth(), data.getDate(), 23, 59, 59, 999);

export interface PeriodBounds { start: Date | null; end: Date | null }

export function periodBounds(period: PeriodKey, start?: string, end?: string): PeriodBounds {
  const hoje = new Date();
  switch (period) {
    case 'all':
      return { start: null, end: null };
    case 'today':
      return { start: inicioDoDia(hoje), end: fimDoDia(hoje) };
    case '7d':
    case '30d':
    case '90d': {
      const dias = period === '7d' ? 7 : period === '30d' ? 30 : 90;
      return { start: inicioDoDia(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - (dias - 1))), end: fimDoDia(hoje) };
    }
    case 'custom': {
      const inicial = start ? parseRecordDate(start) : null;
      const final = end ? parseRecordDate(end) : null;
      return {
        start: inicial ? inicioDoDia(inicial) : null,
        end: final ? fimDoDia(final) : null,
      };
    }
    default:
      return { start: null, end: null };
  }
}

export function isWithinPeriod(value: unknown, period: PeriodKey, start?: string, end?: string): boolean {
  if (period === 'all') return true;
  const data = parseRecordDate(value);
  if (!data) return true;
  const limites = periodBounds(period, start, end);
  if (limites.start && data < limites.start) return false;
  if (limites.end && data > limites.end) return false;
  return true;
}

export function shortDate(value: unknown): string {
  const data = parseRecordDate(value);
  return data ? new Intl.DateTimeFormat('pt-BR').format(data) : '—';
}

export function longDateTime(value: unknown): string {
  const data = parseRecordDate(value);
  return data ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(data) : '—';
}

export function periodHasValue(period: PeriodKey, start: string, end: string): boolean {
  return period !== 'all' && !(period === 'custom' && !start && !end);
}

export function periodDescription(period: PeriodKey, start: string, end: string): string {
  if (period === 'all') return 'Tudo';
  if (period === 'custom') {
    const initial = start ? shortDate(start) : 'início';
    const final = end ? shortDate(end) : 'hoje';
    return `${initial} a ${final}`;
  }
  return PERIOD_OPTIONS.find((item) => item.key === period)?.label ?? 'Tudo';
}
