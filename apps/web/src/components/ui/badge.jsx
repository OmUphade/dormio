import React from 'react';

/**
 * Dormio Badge Primitive (restyled from shadcn structure)
 * Pill shape, distinct semantic hues for modules (hostel, mess, security, payment).
 */
export function Badge({ className = '', variant = 'default', children, ...props }) {
  const baseStyles =
    'inline-flex items-center px-2.5 py-1 rounded-pill text-xs font-semibold select-none transition-colors';

  const variants = {
    default: 'bg-primary text-primary-foreground',
    secondary: 'bg-secondary text-secondary-foreground',
    outline: 'border border-border text-foreground bg-transparent',
    verified: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    cctv: 'bg-sky-50 text-sky-700 border border-sky-200',
    mess: 'bg-amber-50 text-amber-800 border border-amber-200',
    payment: 'bg-teal-50 text-teal-800 border border-teal-200',
    destructive: 'bg-red-50 text-red-700 border border-red-200',
    muted: 'bg-muted text-slate-700',
  };

  const variantClass = variants[variant] || variants.default;

  return (
    <span className={`${baseStyles} ${variantClass} ${className}`.trim()} {...props}>
      {children}
    </span>
  );
}
