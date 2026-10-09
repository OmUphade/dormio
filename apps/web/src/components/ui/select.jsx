'use client';
import React from 'react';

/**
 * Dormio Select Primitive (restyled from shadcn structure)
 * Accessible native dropdown styled with warm tokens and min 44px height.
 */
export const Select = React.forwardRef(function Select(
  {
    options = [],
    value,
    onChange,
    placeholder = 'Select option...',
    className = '',
    disabled = false,
    ...props
  },
  ref
) {
  return (
    <div className="relative w-full">
      <select
        ref={ref}
        value={value}
        onChange={onChange}
        disabled={disabled}
        aria-label={props['aria-label'] || placeholder || 'Select option'}
        className={`flex h-11 w-full appearance-none rounded-md border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50 min-h-[44px] transition-colors ${className}`.trim()}
        {...props}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </div>
  );
});

Select.displayName = 'Select';
