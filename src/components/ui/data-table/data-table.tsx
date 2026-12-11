import { useEffect, useId, useState, useMemo, type ReactNode } from 'react';
import { useSomenteLeitura } from '../../../providers/auth-provider';
import { useFicha } from '../../ficha/ficha-provider';
import { MenuVisoes, useEstadoNoLink, type EstadoTabela } from './visoes';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CalendarRange,
  Check,
  Pencil,
  PanelRightOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  Layers,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Trash2,
  X
} from 'lucide-react';
import { Button, IconButton } from '../button';
import { EmptyState, Skeleton } from '../states';
import { Tooltip } from '../tooltip';
import { ConfirmDialog } from '../confirm-dialog';
import type { ColumnDef, TableFilterConfig } from '../../../types/data-grid';
import { normalizeSearch } from '../../../utils/search';
import {
  PERIOD_OPTIONS,
  isWithinPeriod,
  periodDescription,
  periodHasValue,
  type PeriodKey
} from '../../../utils/date-filters';
import { cn } from '../../../utils/cn';
import { plural, qtd } from '../../../utils/plural';

export interface DataTableProps<T extends { id: string }> {
  columns: ColumnDef<T>[];
  data: T[];
  title?: string;
  subtitle?: string;
  searchPlaceholder?: string;
  searchFields?: (keyof T | string)[];
  filters?: TableFilterConfig[];
  /** Campo de data usado pelo filtro de período. Aceita ISO ou dd/mm/yyyy. */
  dateField?: keyof T | string;
  dateFieldLabel?: string;
  /** Reporta as linhas já ordenadas e filtradas, para exportação fiel. */
  onRowsReady?: (rows: T[]) => void;
  primaryAction?: ReactNode;
  onRefresh?: () => void;
  onDelete?: (ids: string[]) => void;
  /** Abre o editor do registro selecionado, sem excluir e recadastrar. */
  onEdit?: (row: T) => void;
  onRowClick?: (row: T) => void;
  /**
   * Chave da coleção exibida (ex.: 'agrosphere.cadastros.clientes'). Liga a
   * ficha do registro (clique na linha ou no ícone) e a edição rápida, e faz
   * a permissão do perfil sobre essa coleção decidir criar/editar/excluir,
   * qualquer que seja a tela onde a tabela aparece.
   */
  colecao?: string;
  /** Identificador da tabela no link e nas visões salvas. Padrão: o nome da coleção. */
  visao?: string;
  loading?: boolean;
  selectable?: boolean;
  selectedIds?: string[];
  onSelectionChange?: (selectedIds: string[]) => void;
  bulkActions?: (selectedIds: string[], clearSelection: () => void) => ReactNode;
  defaultPageSize?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  className?: string;
  dense?: boolean;
}

export function DataTable<T extends { id: string }>({
  columns,
  data,
  title,
  subtitle,
  searchPlaceholder = 'Buscar registros...',
  searchFields,
  filters,
  dateField,
  dateFieldLabel,
  onRowsReady,
  primaryAction,
  onRefresh,
  onDelete,
  onEdit,
  onRowClick,
  colecao,
  visao,
  loading = false,
  selectable = true,
  selectedIds: controlledSelectedIds,
  onSelectionChange,
  bulkActions,
  defaultPageSize = 10,
  emptyTitle = 'Nenhum registro encontrado',
  emptyDescription = 'Tente ajustar os filtros ou a busca para localizar o que precisa.',
  className,
  dense: initialDense = false
}: DataTableProps<T>) {
  // Telas somente leitura do perfil: sem criar, editar, excluir ou ações em massa.
  const telaSomenteLeitura = useSomenteLeitura();
  const ficha = useFicha();
  const comFicha = ficha.temFicha(colecao);
  const podeAlterar = ficha.podeAlterar(colecao);
  if (colecao ? !podeAlterar : telaSomenteLeitura) {
    primaryAction = undefined;
    onDelete = undefined;
    onEdit = undefined;
    bulkActions = undefined;
    selectable = false;
  }
  const abrirFicha = colecao && comFicha ? (row: T) => ficha.abrirFicha(colecao, row) : undefined;
  // Linha sem outra função abre a ficha; quando o clique já filtra/seleciona, a ficha fica no ícone.
  const fichaNoIcone = Boolean(abrirFicha && onRowClick);
  if (abrirFicha && !onRowClick) onRowClick = abrirFicha;
  if (colecao && comFicha && podeAlterar && !onEdit) onEdit = (row: T) => ficha.abrirFicha(colecao, row, { editar: true });
  const temAcoes = Boolean(onEdit || fichaNoIcone);
  const [internalSelectedIds, setInternalSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({});
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [isDense, setIsDense] = useState(initialDense);
  const [showFilterBar, setShowFilterBar] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [period, setPeriod] = useState<PeriodKey>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const pageSizeId = useId();

  // Estado no link + visões salvas (só em tabelas identificadas).
  const idVisao = visao ?? (colecao ? colecao.split('.').pop() : undefined);
  const estadoTabela = useMemo<EstadoTabela>(() => ({
    q: search, f: activeFilters, o: sortKey, d: sortDirection, p: period, de: customStart, ate: customEnd,
  }), [search, activeFilters, sortKey, sortDirection, period, customStart, customEnd]);
  const aplicarEstado = (e: EstadoTabela) => {
    setSearch(e.q); setActiveFilters(e.f); setSortKey(e.o); setSortDirection(e.d);
    setPeriod(e.p as PeriodKey); setCustomStart(e.de); setCustomEnd(e.ate); setCurrentPage(1);
    if (Object.keys(e.f).length) setShowFilterBar(true);
  };
  useEstadoNoLink(idVisao, estadoTabela, aplicarEstado);

  const selectedIds = (controlledSelectedIds ?? internalSelectedIds).filter((id) => data.some((row) => row.id === id));
  const setSelectedIds = (ids: string[]) => {
    if (onSelectionChange) onSelectionChange(ids);
    else setInternalSelectedIds(ids);
  };

  // Search filtering
  const filteredData = useMemo(() => {
    let result = [...data];

    // Filter by text search
    if (search.trim()) {
      const query = normalizeSearch(search);
      result = result.filter((item) => {
        if (searchFields && searchFields.length > 0) {
          return searchFields.some((field) => {
            const val = (item as Record<string, unknown>)[field as string];
            return val !== undefined && val !== null ? normalizeSearch(String(val)).includes(query) : false;
          });
        }
        return Object.values(item).some((val) =>
          val !== undefined && val !== null ? normalizeSearch(String(val)).includes(query) : false
        );
      });
    }

    // Filter by specific filter categories
    Object.entries(activeFilters).forEach(([key, val]) => {
      if (!val || val === 'ALL') return;
      result = result.filter((item) => {
        const itemVal = String((item as Record<string, unknown>)[key] ?? '');
        return itemVal.toLowerCase() === val.toLowerCase();
      });
    });

    // Filter by period when a date field is available
    if (dateField && periodHasValue(period, customStart, customEnd)) {
      const chave = String(dateField);
      result = result.filter((item) => isWithinPeriod((item as Record<string, unknown>)[chave], period, customStart, customEnd));
    }

    // Sorting
    if (sortKey) {
      result.sort((a, b) => {
        const valA = (a as Record<string, unknown>)[sortKey];
        const valB = (b as Record<string, unknown>)[sortKey];

        if (valA === valB) return 0;
        if (valA === null || valA === undefined) return 1;
        if (valB === null || valB === undefined) return -1;

        if (typeof valA === 'number' && typeof valB === 'number') {
          return sortDirection === 'asc' ? valA - valB : valB - valA;
        }

        const strA = String(valA);
        const strB = String(valB);
        return sortDirection === 'asc'
          ? strA.localeCompare(strB, 'pt-BR')
          : strB.localeCompare(strA, 'pt-BR');
      });
    }

    return result;
  }, [data, search, searchFields, activeFilters, sortKey, sortDirection, dateField, period, customStart, customEnd]);

  // Publica a listagem final (ordenada e filtrada) para exportação fiel.
  // A assinatura evita laço infinito: arrays literais de configuração
  // recriam `filteredData` a cada render, mas o conteúdo permanece igual.
  const notificarLinhas = onRowsReady;
  const assinaturaLinhas = useMemo(() => filteredData.map((linha) => linha.id).join('|'), [filteredData]);
  useEffect(() => {
    notificarLinhas?.(filteredData);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assinaturaLinhas, notificarLinhas]);

  // Pagination calculation
  const totalItems = filteredData.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedData = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, safePage, pageSize]);

  // Selection handlers
  const allCurrentSelected =
    paginatedData.length > 0 &&
    paginatedData.every((item) => selectedIds.includes(item.id));

  const toggleSelectAll = () => {
    if (allCurrentSelected) {
      const currentIds = new Set(paginatedData.map((d) => d.id));
      setSelectedIds(selectedIds.filter((id) => !currentIds.has(id)));
    } else {
      const newIds = new Set([...selectedIds, ...paginatedData.map((d) => d.id)]);
      setSelectedIds(Array.from(newIds));
    }
  };

  const toggleSelectRow = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((sId) => sId !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleSort = (key: string) => {
    if (sortKey === key) {
      if (sortDirection === 'asc') setSortDirection('desc');
      else {
        setSortKey(null);
        setSortDirection('asc');
      }
    } else {
      setSortKey(key);
      setSortDirection('asc');
    }
  };

  const clearSelection = () => setSelectedIds([]);

  return (
    <div className={cn('data-table-container', className)} data-permite-edicao={colecao && podeAlterar ? '' : undefined}>
      {/* Top action & search bar */}
      <div className="data-table-toolbar">
        <div className="data-table-header-left">
          {title && (
            <div className="data-table-title-wrap">
              <h2 className="data-table-title">{title}</h2>
              {subtitle && <p className="data-table-subtitle">{subtitle}</p>}
            </div>
          )}

          {/* Quick Search */}
          <div className="data-table-search">
            <Search size={16} className="search-icon" aria-hidden="true" />
            <input
              type="text"
              placeholder={searchPlaceholder}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              aria-label={searchPlaceholder}
            />
            {search && (
              <button
                type="button"
                className="clear-search-btn"
                onClick={() => setSearch('')}
                aria-label="Limpar busca"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Filter toggle button if filters provided */}
          {filters && filters.length > 0 && (
            <button
              type="button"
              className={cn(
                'table-filter-toggle-btn',
                (showFilterBar || Object.keys(activeFilters).length > 0) && 'filter-active'
              )}
              onClick={() => setShowFilterBar(!showFilterBar)}
              aria-expanded={showFilterBar}
            >
              <Filter size={15} />
              <span>Filtros</span>
              {Object.keys(activeFilters).length > 0 && (
                <span className="filter-count-badge">
                  {Object.keys(activeFilters).length}
                </span>
              )}
            </button>
          )}

          {idVisao && <MenuVisoes id={idVisao} estado={estadoTabela} aplicar={aplicarEstado} />}

          {/* Period filter — only when the records carry a date field */}
          {dateField && (
            <div className="table-period" role="group" aria-label={`Filtrar por ${dateFieldLabel ?? 'per\u00edodo'}`}>
              <span className="table-period-label">
                <CalendarRange size={14} aria-hidden="true" />
                {dateFieldLabel ?? 'Período'}
              </span>
              <div className="table-period-options">
                {PERIOD_OPTIONS.map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    className={cn('filter-chip', period === option.key && 'filter-chip-selected')}
                    aria-pressed={period === option.key}
                    onClick={() => {
                      setPeriod(option.key);
                      setCurrentPage(1);
                    }}
                  >
                    {option.label}
                  </button>
                ))}
                <button
                  type="button"
                  className={cn('filter-chip', period === 'custom' && 'filter-chip-selected')}
                  aria-pressed={period === 'custom'}
                  onClick={() => {
                    setPeriod('custom');
                    setCurrentPage(1);
                  }}
                >
                  Período personalizado
                </button>
              </div>
              {period === 'custom' && (
                <div className="table-period-dates">
                  <label>
                    <span>Data inicial</span>
                    <input type="date" value={customStart} onChange={(e) => { setCustomStart(e.target.value); setCurrentPage(1); }} />
                  </label>
                  <label>
                    <span>Data final</span>
                    <input type="date" value={customEnd} onChange={(e) => { setCustomEnd(e.target.value); setCurrentPage(1); }} />
                  </label>
                </div>
              )}
              {periodHasValue(period, customStart, customEnd) && (
                <span className="table-period-active">
                  {periodDescription(period, customStart, customEnd)}
                  <button
                    type="button"
                    className="table-period-clear"
                    aria-label="Limpar filtro de periodo"
                    onClick={() => { setPeriod('all'); setCustomStart(''); setCustomEnd(''); setCurrentPage(1); }}
                  >
                    <X size={11} aria-hidden="true" />
                  </button>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right side controls */}
        <div className="data-table-header-right">
          <Tooltip content={isDense ? 'Modo Espaçoso' : 'Modo Compacto'}>
            <IconButton
              icon={Layers}
              label="Alternar densidade da tabela"
              onClick={() => setIsDense(!isDense)}
            />
          </Tooltip>

          {onRefresh && (
            <Tooltip content="Atualizar listagem">
              <IconButton icon={RefreshCw} label="Recarregar dados" onClick={onRefresh} />
            </Tooltip>
          )}

          {primaryAction}
        </div>
      </div>

      {/* Expandable Filter Bar */}
      {showFilterBar && filters && filters.length > 0 && (
        <div className="data-table-filter-drawer">
          <div className="filter-drawer-header">
            <span className="filter-drawer-label">
              <SlidersHorizontal size={14} />
              Filtrar por atributos
            </span>
            {Object.keys(activeFilters).length > 0 && (
              <button
                type="button"
                className="text-link text-xs"
                onClick={() => { setActiveFilters({}); setPeriod('all'); setCustomStart(''); setCustomEnd(''); setCurrentPage(1); }}
              >
                Limpar todos os filtros
              </button>
            )}
          </div>
          <div className="filter-chips-grid">
            {filters.map((filter) => (
              <div key={filter.key} className="filter-group-block">
                <span className="filter-group-title">{filter.label}</span>
                <div className="filter-options-row">
                  <button
                    type="button"
                    className={cn(
                      'filter-chip',
                      !activeFilters[filter.key] && 'filter-chip-selected'
                    )}
                    onClick={() => {
                      const next = { ...activeFilters };
                      delete next[filter.key];
                      setActiveFilters(next);
                      setCurrentPage(1);
                    }}
                  >
                    Todos
                  </button>
                  {filter.options.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={cn(
                        'filter-chip',
                        activeFilters[filter.key] === opt.value && 'filter-chip-selected'
                      )}
                      onClick={() => {
                        setActiveFilters({
                          ...activeFilters,
                          [filter.key]: opt.value
                        });
                        setCurrentPage(1);
                      }}
                    >
                      {opt.label}
                      {opt.count !== undefined && (
                        <span className="filter-chip-count">{opt.count}</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Floating Bulk Action Bar */}
      {selectable && selectedIds.length > 0 && (
        <div className="bulk-action-bar" role="status" aria-live="polite">
          <div className="bulk-info">
            <span className="bulk-badge">{selectedIds.length}</span>
            <span>selecionado{selectedIds.length > 1 ? 's' : ''}</span>
          </div>

          <div className="bulk-actions-content">
            {bulkActions ? (
              bulkActions(selectedIds, clearSelection)
            ) : (
              <>
                {onEdit && selectedIds.length === 1 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const row = data.find((item) => item.id === selectedIds[0]);
                      if (row) onEdit(row);
                    }}
                  >
                    <Pencil size={14} /> Editar registro
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const rows = data.filter((row) => selectedIds.includes(row.id));
                    const fields = columns.filter((column) => rows.some((row) => column.key in row));
                    const escape = (value: unknown) => {
                      const text = String(value ?? '');
                      const safe = /^[=+@\t\r]|^-\D/.test(text) ? `'${text}` : text;
                      return `"${safe.replace(/"/g, '""')}"`;
                    };
                    const content = [fields.map((field) => escape(field.header)).join(';'), ...rows.map((row) => fields.map((field) => escape((row as Record<string, unknown>)[field.key])).join(';'))].join('\r\n');
                    const url = URL.createObjectURL(new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' }));
                    const link = document.createElement('a');
                    link.setAttribute('href', url);
                    link.setAttribute('download', `its-agroservice_${Date.now()}.csv`);
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                  }}
                >
                  <Download size={14} /> Exportar Seleção
                </Button>
                {onDelete && <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 size={14} /> Excluir
                </Button>}
              </>
            )}
          </div>

          <button
            type="button"
            className="bulk-close-btn"
            onClick={clearSelection}
            aria-label="Desmarcar todos"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Table wrapper */}
      <div className={cn('data-table-scroll', isDense && 'table-dense')} onScroll={(e) => e.currentTarget.classList.toggle('rolou-lado', e.currentTarget.scrollLeft > 0)}>
        <table className="data-table" aria-label={title ?? searchPlaceholder}>
          <thead>
            <tr>
              {selectable && (
                <th className="th-checkbox" scope="col">
                  <label className="checkbox-wrap">
                    <input
                      type="checkbox"
                      checked={allCurrentSelected}
                      ref={(input) => { if (input) input.indeterminate = !allCurrentSelected && paginatedData.some((row) => selectedIds.includes(row.id)); }}
                      onChange={toggleSelectAll}
                      aria-label="Selecionar todos os itens da página atual"
                    />
                    <span className="checkbox-indicator">
                      {allCurrentSelected && <Check size={11} />}
                    </span>
                  </label>
                </th>
              )}

              {columns.map((col) => {
                const isSorted = sortKey === col.key;
                return (
                  <th
                    key={col.key}
                    scope="col"
                    style={{ width: col.width }}
                    className={cn(
                      col.align === 'center' && 'text-center',
                      col.align === 'right' && 'text-right',
                      col.sortable !== false && 'th-sortable'
                    )}
                    aria-sort={isSorted ? sortDirection === 'asc' ? 'ascending' : 'descending' : undefined}
                  >
                    <button type="button" disabled={col.sortable === false} className="th-content"
                      onClick={() => handleSort(col.key)} aria-label={col.header ? `Ordenar por ${col.header}` : 'Acoes'}>
                      <span>{col.header}</span>
                      {col.sortable !== false && (
                        <span className="sort-icon-wrap">
                          {isSorted ? (
                            sortDirection === 'asc' ? (
                              <ArrowUp size={13} className="text-accent" />
                            ) : (
                              <ArrowDown size={13} className="text-accent" />
                            )
                          ) : (
                            <ArrowUpDown size={12} className="sort-idle" />
                          )}
                        </span>
                      )}
                    </button>
                  </th>
                );
              })}
              {temAcoes && (
                <th className="th-actions" scope="col">
                  <span className="sr-only">Ações do registro</span>
                </th>
              )}
            </tr>
          </thead>

          <tbody>
            {loading ? (
              Array.from({ length: pageSize }).map((_, idx) => (
                <tr key={idx} className="skeleton-row">
                  {selectable && (
                    <td>
                      <Skeleton style={{ width: 16, height: 16, borderRadius: 3 }} />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td key={col.key}>
                      <Skeleton style={{ width: '80%', height: 16 }} />
                    </td>
                  ))}
                </tr>
              ))
            ) : paginatedData.length > 0 ? (
              paginatedData.map((row, rIdx) => {
                const isSelected = selectedIds.includes(row.id);
                return (
                  <tr
                    key={row.id}
                    className={cn(
                      'data-row',
                      isSelected && 'row-selected',
                      onRowClick && 'row-clickable'
                    )}
                    onClick={() => onRowClick && onRowClick(row)}
                    tabIndex={onRowClick ? 0 : undefined}
                    onKeyDown={(event) => {
                      if (event.target === event.currentTarget && onRowClick && (event.key === 'Enter' || event.key === ' ')) {
                        event.preventDefault(); onRowClick(row);
                      }
                    }}
                  >
                    {selectable && (
                      <td
                        className="td-checkbox"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <label className="checkbox-wrap">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectRow(row.id)}
                            aria-label={`Selecionar item ${rIdx + 1}`}
                          />
                          <span className="checkbox-indicator">
                            {isSelected && <Check size={11} />}
                          </span>
                        </label>
                      </td>
                    )}

                    {columns.map((col) => (
                      <td
                        key={col.key}
                        data-label={typeof col.header === 'string' ? col.header : undefined}
                        className={cn(
                          col.align === 'center' && 'text-center',
                          col.align === 'right' && 'text-right'
                        )}
                      >
                        {col.render
                          ? col.render(row, rIdx)
                          : String((row as Record<string, unknown>)[col.key] ?? '—')}
                      </td>
                    ))}

                    {temAcoes && (
                      <td className="td-actions" onClick={(event) => event.stopPropagation()}>
                        {fichaNoIcone && abrirFicha && (
                          <button type="button" className="table-action-btn ficha-action" aria-label={`Abrir ficha do registro ${rIdx + 1}`}
                            title="Abrir ficha" onClick={() => abrirFicha(row)}>
                            <PanelRightOpen size={14} />
                          </button>
                        )}
                        {onEdit && <button
                          type="button"
                          className="table-action-btn edit-action"
                          aria-label={`Editar registro ${rIdx + 1}`}
                          title="Editar registro"
                          onClick={() => onEdit(row)}
                        >
                          <Pencil size={14} />
                        </button>}
                      </td>
                    )}
                  </tr>
                );
              })
            ) : (
              <tr>
                <td
                  colSpan={columns.length + (selectable ? 1 : 0) + (temAcoes ? 1 : 0)}
                  className="empty-cell"
                >
                  <EmptyState
                    title={emptyTitle}
                    description={emptyDescription}
                    action={
                      search || Object.keys(activeFilters).length > 0 ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setSearch('');
                            setActiveFilters({});
                            setPeriod('all');
                            setCustomStart('');
                            setCustomEnd('');
                          }}
                        >
                          Limpar busca e filtros
                        </Button>
                      ) : undefined
                    }
                  />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modern Ergonomic Footer / Pagination */}
      <div className="data-table-footer">
        <div className="table-footer-left">
          <span className="page-summary">
            Exibindo{' '}
            <strong>
              {totalItems === 0
                ? 0
                : (safePage - 1) * pageSize + 1}
              -
              {Math.min(safePage * pageSize, totalItems)}
            </strong>{' '}
            de <strong>{totalItems}</strong> registros
          </span>

          <div className="page-size-selector">
            <label htmlFor={pageSizeId}>Itens por página:</label>
            <select
              id={pageSizeId}
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
            >
              {Array.from(new Set([defaultPageSize, 10, 20, 50])).sort((a, b) => a - b).map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
          </div>
        </div>

        <div className="table-pagination">
          <button
            type="button"
            className="pagination-btn"
            disabled={safePage <= 1}
            onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
            aria-label="Página anterior"
          >
            <ChevronLeft size={16} />
          </button>

          <span className="page-indicator">
            Página <strong>{safePage}</strong> de <strong>{totalPages}</strong>
          </span>

          <button
            type="button"
            className="pagination-btn"
            disabled={safePage >= totalPages}
            onClick={() => setCurrentPage(Math.min(totalPages, safePage + 1))}
            aria-label="Próxima página"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
      {onDelete && <ConfirmDialog open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Excluir registros selecionados?"
        description={`${qtd(selectedIds.length, 'registro')} ${plural(selectedIds.length, 'será removido', 'serão removidos')} deste cadastro.`} confirmLabel="Excluir registros" destructive
        onConfirm={() => { onDelete(selectedIds); clearSelection(); }} />}
    </div>
  );
}
