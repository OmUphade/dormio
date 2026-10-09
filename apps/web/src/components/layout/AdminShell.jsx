import React from 'react';

/**
 * AdminShell App Shell (Platform Admin Console)
 */
export function AdminShell({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-foreground font-body">
      <header className="flex h-16 items-center justify-between border-b border-slate-300 bg-white px-6">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-md bg-slate-900 text-white flex items-center justify-center font-bold text-sm">
            D
          </div>
          <h1 className="font-heading text-base font-bold text-foreground">
            Dormio Platform Admin
          </h1>
        </div>
        <div className="flex items-center gap-4 text-sm text-slate-600">
          <span>Verification Queue (14)</span>
          <span>Reports (2)</span>
          <span className="font-semibold text-foreground">SuperAdmin</span>
        </div>
      </header>
      <main className="flex-1 p-6 container-page">{children}</main>
    </div>
  );
}

export default AdminShell;
