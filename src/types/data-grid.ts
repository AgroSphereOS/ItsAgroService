import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export type SortDirection = 'asc' | 'desc';

export interface ColumnDef<T> {
  key: string;
  header: string;
  width?: string | number;
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
  render?: (row: T, index: number) => ReactNode;
}

export interface TableFilterOption {
  label: string;
  value: string;
  count?: number;
}

export interface TableFilterConfig {
  key: string;
  label: string;
  options: TableFilterOption[];
}

export interface PaginationState {
  page: number;
  pageSize: number;
}

export interface DetailField {
  label: string;
  value: ReactNode;
  icon?: LucideIcon;
  copyable?: boolean;
}

export interface DetailSection {
  title: string;
  fields: DetailField[];
}
