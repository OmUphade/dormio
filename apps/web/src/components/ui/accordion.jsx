'use client';
import React, { useState } from 'react';

/**
 * Dormio Accordion Primitive (restyled from shadcn structure)
 */
export function Accordion({ children, className = '' }) {
  return (
    <div className={`divide-y divide-border rounded-lg border border-border bg-white ${className}`}>
      {children}
    </div>
  );
}

export function AccordionItem({ title, icon, defaultOpen = false, children, className = '' }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className={`transition-colors ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between p-4 text-left font-medium text-foreground hover:bg-muted/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary min-h-[48px]"
      >
        <span className="flex items-center gap-3">
          {icon && <span className="text-primary">{icon}</span>}
          <span className="text-sm font-semibold">{title}</span>
        </span>
        <svg
          className={`h-5 w-5 text-slate-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {isOpen && (
        <div className="px-4 pb-4 pt-1 text-sm text-slate-600 animate-in fade-in-0 duration-150">
          {children}
        </div>
      )}
    </div>
  );
}
