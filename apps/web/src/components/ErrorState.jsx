import React from 'react';

/**
 * Dormio ErrorState Component
 * Standard system error presentation with retry action.
 */
export function ErrorState({
  title = 'Something went wrong',
  description = 'An error occurred while loading this data. Please try again.',
  retryLabel = 'Try Again',
  onRetry,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-red-200 bg-red-50/50 p-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-pill bg-red-100 text-red-700 text-xl mb-3">
        ⚠️
      </div>
      <h3 className="font-heading text-base font-bold text-red-900">{title}</h3>
      <p className="mt-1 text-sm text-red-700 max-w-sm">{description}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 px-4 py-2 rounded-md bg-red-600 text-white text-sm font-semibold hover:bg-red-700 min-h-[40px] transition-colors"
        >
          {retryLabel}
        </button>
      )}
    </div>
  );
}

export default ErrorState;
