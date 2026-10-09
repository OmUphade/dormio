import React from 'react';

/**
 * Dormio EmptyState Component
 * Clean, warm empty container with helpful guidance and action CTA.
 */
export function EmptyState({
  title = 'No records found',
  description = 'Try adjusting your search filters or check back later.',
  actionLabel,
  onAction,
  icon,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-white/60 p-10 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-pill bg-muted text-primary text-2xl mb-4">
        {icon || '🔍'}
      </div>
      <h3 className="font-heading text-base font-bold text-foreground">{title}</h3>
      <p className="mt-1 text-sm text-slate-500 max-w-sm">{description}</p>
      {actionLabel && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 px-5 py-2.5 rounded-md bg-primary text-white text-sm font-semibold hover:bg-orange-700 min-h-[44px] transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export default EmptyState;
