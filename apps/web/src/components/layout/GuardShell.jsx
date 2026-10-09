'use client';
import React from 'react';

/**
 * GuardShell App Shell (Gate Scanner PWA View)
 * High-contrast, minimal layout optimized for security guards in bright sunlight.
 */
export function GuardShell({ gateName = 'Main Gate', guardName = 'Ramesh K.', children }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-900 text-white font-body selection:bg-sky-500">
      {/* High-Contrast Guard Header */}
      <header className="flex h-16 items-center justify-between border-b border-slate-800 bg-slate-950 px-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-pill bg-sky-600 font-bold text-white text-lg">
            🛡️
          </div>
          <div>
            <h1 className="font-heading text-sm font-bold text-white tracking-wide">{gateName}</h1>
            <p className="text-xs text-slate-400">Guard: {guardName}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-emerald-950 px-3 py-1 text-xs font-semibold text-emerald-400 border border-emerald-800">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Scanner Active
          </span>
        </div>
      </header>

      {/* Viewfinder / Main Area */}
      <main className="flex-1 flex flex-col p-4 max-w-md mx-auto w-full">{children}</main>
    </div>
  );
}

export default GuardShell;
