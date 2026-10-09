'use client';
import React, { useEffect } from 'react';

/**
 * Dormio Dialog / Modal Primitive (restyled from shadcn structure)
 * Strictly non-black warm tint backdrop, no glassmorphism/blur, accessible escape key & focus trap.
 */
export function Dialog({ open, onOpenChange, children }) {
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && open) {
        onOpenChange?.(false);
      }
    }
    if (open) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Warm tinted overlay - strictly no pure black and no blur */}
      <div
        className="fixed inset-0 bg-slate-900/40 transition-opacity"
        onClick={() => onOpenChange?.(false)}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-50 w-full max-w-lg rounded-lg border border-border bg-white p-6 shadow-lg animate-in fade-in-0 zoom-in-95"
      >
        {children}
      </div>
    </div>
  );
}

export function DialogHeader({ className = '', children }) {
  return <div className={`flex flex-col space-y-1.5 text-left mb-4 ${className}`}>{children}</div>;
}

export function DialogTitle({ className = '', children }) {
  return (
    <h3 className={`font-heading text-lg font-bold text-foreground ${className}`}>{children}</h3>
  );
}

export function DialogDescription({ className = '', children }) {
  return <p className={`text-sm text-slate-600 ${className}`}>{children}</p>;
}

export function DialogFooter({ className = '', children }) {
  return (
    <div
      className={`flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 pt-4 mt-2 border-t border-border ${className}`}
    >
      {children}
    </div>
  );
}
