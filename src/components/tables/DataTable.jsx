import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
} from 'lucide-react';
import { EmptyState } from '../common/EmptyState';

export function DataTable({
  data = [],
  columns = [],
  searchable = true,
  searchPlaceholder = 'Search records...',
  defaultSortKey = null,
  defaultSortDir = 'asc',
  pageSizeOptions = [10, 20, 50, 100],
  defaultPageSize = 20,
  emptyTitle = 'No matching records',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  toolbarLeft,
  toolbarRight,
  onRowClick,
  rowClassName,
  footerRow,
  stickyHeader = true,
}) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState(defaultSortKey);
  const [sortDir, setSortDir] = useState(defaultSortDir);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data;
    return data.filter((row) =>
      columns.some((col) => {
        if (col.searchable === false) return false;
        const val =
          typeof col.searchValue === 'function'
            ? col.searchValue(row)
            : typeof col.accessor === 'function'
              ? col.accessor(row)
              : row[col.key];
        return String(val ?? '').toLowerCase().includes(q);
      })
    );
  }, [data, columns, query]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return filtered;
    const dir = sortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const va =
        typeof col.sortValue === 'function'
          ? col.sortValue(a)
          : typeof col.accessor === 'function'
            ? col.accessor(a)
            : a[col.key];
      const vb =
        typeof col.sortValue === 'function'
          ? col.sortValue(b)
          : typeof col.accessor === 'function'
            ? col.accessor(b)
            : b[col.key];
      if (va === vb) return 0;
      if (va === null || va === undefined || va === '') return 1;
      if (vb === null || vb === undefined || vb === '') return -1;
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
      return String(va).localeCompare(String(vb), undefined, { numeric: true }) * dir;
    });
  }, [filtered, columns, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const paged = sorted.slice(startIdx, startIdx + pageSize);

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setPage(1);
  };

  return (
    <div className="erp-card overflow-hidden">
      {(searchable || toolbarLeft || toolbarRight) && (
        <div className="flex flex-col gap-3 border-b border-slate-900/[0.06] bg-white/30 px-4 py-3.5 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between no-print">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            {searchable && (
              <div className="relative w-full max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder={searchPlaceholder}
                  className="erp-input py-1.5 pl-9 text-xs sm:text-sm"
                />
              </div>
            )}
            {toolbarLeft}
          </div>
          {toolbarRight && (
            <div className="flex flex-wrap items-center gap-2">{toolbarRight}</div>
          )}
        </div>
      )}

      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead
            className={`glass-table-head text-[11px] font-bold uppercase tracking-wider text-slate-600 ${
              stickyHeader ? 'sticky top-0 z-10' : ''
            }`}
          >
            <tr>
              {columns.map((col) => {
                const sortable = col.sortable !== false;
                const active = sortKey === col.key;
                return (
                  <th
                    key={col.key}
                    className={`border-b border-slate-900/[0.08] px-4 py-3 ${
                      col.align === 'right'
                        ? 'text-right'
                        : col.align === 'center'
                          ? 'text-center'
                          : 'text-left'
                    } ${col.headerClassName || ''}`}
                  >
                    {sortable ? (
                      <button
                        type="button"
                        onClick={() => handleSort(col.key)}
                        className={`inline-flex items-center gap-1 transition-colors hover:text-slate-900 ${
                          col.align === 'right' ? 'flex-row-reverse' : ''
                        }`}
                      >
                        <span>{col.label}</span>
                        {active ? (
                          sortDir === 'asc' ? (
                            <ArrowUp className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <ArrowDown className="h-3.5 w-3.5 text-emerald-600" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-40" />
                        )}
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-900/[0.06] bg-transparent">
            {paged.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>
                  <EmptyState
                    title={emptyTitle}
                    description={emptyDescription}
                    compact
                  />
                </td>
              </tr>
            ) : (
              paged.map((row, idx) => (
                <tr
                  key={row.id || row.key || `${safePage}-${idx}`}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`transition-colors duration-150 hover:bg-white/55 ${
                    onRowClick ? 'cursor-pointer' : ''
                  } ${rowClassName ? rowClassName(row) : ''}`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 text-slate-700 ${
                        col.align === 'right'
                          ? 'text-right tabular-nums'
                          : col.align === 'center'
                            ? 'text-center'
                            : 'text-left'
                      } ${col.cellClassName || ''}`}
                    >
                      {col.render
                        ? col.render(row, startIdx + idx)
                        : typeof col.accessor === 'function'
                          ? col.accessor(row)
                          : row[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
          {footerRow && paged.length > 0 && (
            <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-semibold text-slate-900">
              {footerRow}
            </tfoot>
          )}
        </table>
      </div>

      {sorted.length > 0 && (
        <div className="flex flex-col gap-2.5 border-t border-slate-900/[0.06] bg-white/30 px-4 py-3 text-xs text-slate-600 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between no-print">
          <div className="flex items-center gap-3">
            <span>
              Showing <strong className="text-slate-900">{startIdx + 1}</strong>–
              <strong className="text-slate-900">
                {Math.min(startIdx + pageSize, sorted.length)}
              </strong>{' '}
              of <strong className="text-slate-900">{sorted.length}</strong> records
            </span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="glass-pill rounded-full px-2.5 py-1 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-none"
            >
              {pageSizeOptions.map((n) => (
                <option key={n} value={n}>
                  {n} / page
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 font-semibold text-slate-700 transition-all hover:bg-white/85 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <span className="px-2 font-bold text-slate-800 tabular-nums">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="glass-pill inline-flex h-8 items-center gap-1 rounded-full px-3 font-semibold text-slate-700 transition-all hover:bg-white/85 disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
