import React from 'react';

/**
 * Dormio Input Primitive (restyled from shadcn structure)
 * Accessible 44px min height, warm borders, terracotta focus ring.
 */
export const Input = React.forwardRef(function Input(
  { className = '', type = 'text', disabled = false, error = false, ...props },
  ref
) {
  const baseStyles =
    'flex h-11 w-full rounded-md border bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 min-h-[44px] transition-colors';

  const borderStyles = error
    ? 'border-destructive focus-visible:ring-destructive'
    : 'border-slate-300 focus-visible:border-primary';

  return (
    <input
      type={type}
      ref={ref}
      disabled={disabled}
      className={`${baseStyles} ${borderStyles} ${className}`.trim()}
      {...props}
    />
  );
});

Input.displayName = 'Input';
