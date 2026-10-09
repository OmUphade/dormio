import React from 'react';

/**
 * Dormio LoadingSkeleton Component
 * Accessible animated placeholder blocks matching Dormio's warm canvas.
 */
export function LoadingSkeleton({ className = '', variant = 'card', count = 1 }) {
  const items = Array.from({ length: count });

  if (variant === 'card') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((_, i) => (
          <div
            key={i}
            className={`rounded-lg border border-border bg-white p-4 space-y-4 shadow-sm animate-pulse ${className}`}
          >
            <div className="h-44 bg-slate-200 rounded-md w-full" />
            <div className="space-y-2">
              <div className="h-4 bg-slate-200 rounded w-3/4" />
              <div className="h-3 bg-slate-200 rounded w-1/2" />
            </div>
            <div className="pt-2 flex justify-between items-center border-t border-border">
              <div className="h-5 bg-slate-200 rounded w-1/4" />
              <div className="h-8 bg-slate-200 rounded w-1/3" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'text') {
    return (
      <div className={`space-y-2.5 animate-pulse ${className}`}>
        {items.map((_, i) => (
          <div key={i} className="h-4 bg-slate-200 rounded w-full" />
        ))}
      </div>
    );
  }

  return <div className={`h-11 bg-slate-200 rounded-md animate-pulse ${className}`} />;
}

export default LoadingSkeleton;
