import React from 'react';

/**
 * Dormio Table Primitive (restyled from shadcn structure)
 * Semantic HTML table with warm borders and high contrast.
 */
export function Table({ className = '', children, ...props }) {
  return (
    <div className="relative w-full overflow-auto rounded-lg border border-border bg-white">
      <table className={`w-full caption-bottom text-sm text-left ${className}`} {...props}>
        {children}
      </table>
    </div>
  );
}

export function TableHeader({ className = '', children, ...props }) {
  return (
    <thead
      className={`bg-muted border-b border-border text-xs uppercase tracking-wider text-slate-600 ${className}`}
      {...props}
    >
      {children}
    </thead>
  );
}

export function TableBody({ className = '', children, ...props }) {
  return (
    <tbody className={`divide-y divide-border ${className}`} {...props}>
      {children}
    </tbody>
  );
}

export function TableRow({ className = '', children, ...props }) {
  return (
    <tr className={`hover:bg-muted/40 transition-colors ${className}`} {...props}>
      {children}
    </tr>
  );
}

export function TableHead({ className = '', children, ...props }) {
  return (
    <th className={`h-11 px-4 py-3 font-semibold text-slate-700 ${className}`} {...props}>
      {children}
    </th>
  );
}

export function TableCell({ className = '', children, ...props }) {
  return (
    <td className={`p-4 align-middle text-slate-800 ${className}`} {...props}>
      {children}
    </td>
  );
}
