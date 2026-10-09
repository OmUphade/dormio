'use client';
import React, { useState } from 'react';

/**
 * Dormio DataTable Component
 * Accessible data table with column sorting, status chips, search filtering, and pagination.
 */
export function DataTable({
  columns = [],
  data = [],
  keyField = 'id',
  searchable = true,
  searchPlaceholder = 'Filter records...',
  pageSize = 5,
  emptyMessage = 'No records found.',
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  // Search filtering
  const filtered = data.filter((row) => {
    if (!searchTerm) return true;
    return Object.values(row).some((val) =>
      String(val).toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  // Sorting
  const sorted = [...filtered].sort((a, b) => {
    if (!sortField) return 0;
    const valA = a[sortField];
    const valB = b[sortField];
    if (valA < valB) return sortAsc ? -1 : 1;
    if (valA > valB) return sortAsc ? 1 : -1;
    return 0;
  });

  // Pagination
  const totalPages = Math.ceil(sorted.length / pageSize) || 1;
  const paginated = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  function handleSort(col) {
    if (!col.sortable) return;
    const field = col.field || col.key;
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  }

  return (
    <div className="w-full space-y-4">
      {searchable && (
        <div className="flex items-center justify-between">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="h-10 w-full max-w-sm rounded-md border border-slate-300 bg-white px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          />
          <span className="text-xs text-slate-500 font-medium">
            Showing {sorted.length} records
          </span>
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-border bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted text-xs uppercase text-slate-600 border-b border-border">
            <tr>
              {columns.map((col) => {
                const field = col.field || col.key;
                const header = col.header || col.label;
                return (
                  <th
                    key={field}
                    onClick={() => handleSort(col)}
                    className={`px-4 py-3 font-semibold ${
                      col.sortable ? 'cursor-pointer select-none hover:text-foreground' : ''
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>{header}</span>
                      {col.sortable && sortField === field && <span>{sortAsc ? '↑' : '↓'}</span>}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paginated.length > 0 ? (
              paginated.map((row) => (
                <tr key={row[keyField]} className="hover:bg-muted/40 transition-colors">
                  {columns.map((col) => {
                    const field = col.field || col.key;
                    return (
                      <td key={field} className="px-4 py-3.5 text-slate-700">
                        {col.render ? col.render(row[field], row) : row[field]}
                      </td>
                    );
                  })}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="px-4 py-8 text-center text-slate-500">
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-2">
          <span className="text-xs text-slate-500">
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-md border border-border text-xs font-medium hover:bg-muted disabled:opacity-40 min-h-[36px]"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-md border border-border text-xs font-medium hover:bg-muted disabled:opacity-40 min-h-[36px]"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default DataTable;
