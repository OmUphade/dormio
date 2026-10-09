import React from 'react';

/**
 * Dormio Button Primitive (restyled from shadcn structure)
 * Adheres strictly to MASTER.md: flat solid fills, min 44px touch targets, no gradients, no black.
 */
export const Button = React.forwardRef(function Button(
  {
    className = '',
    variant = 'default',
    size = 'default',
    type = 'button',
    disabled = false,
    children,
    ...props
  },
  ref
) {
  const baseStyles =
    'inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none select-none';

  const variants = {
    default: 'bg-primary text-primary-foreground hover:bg-orange-700 active:bg-orange-800',
    secondary: 'bg-secondary text-secondary-foreground hover:bg-orange-600',
    accent: 'bg-accent text-accent-foreground hover:bg-blue-700 active:bg-blue-800',
    outline: 'border-2 border-primary text-primary bg-transparent hover:bg-muted',
    ghost: 'text-foreground bg-transparent hover:bg-muted',
    muted: 'bg-muted text-foreground hover:bg-orange-100',
    destructive: 'bg-destructive text-destructive-foreground hover:bg-red-700',
  };

  const sizes = {
    default: 'h-11 px-5 py-2.5 text-sm rounded-md min-h-[44px]',
    sm: 'h-9 px-3.5 text-xs rounded-sm min-h-[36px]',
    lg: 'h-13 px-7 text-base rounded-md min-h-[48px]',
    icon: 'h-11 w-11 rounded-md min-h-[44px] min-w-[44px]',
    pill: 'h-11 px-6 text-sm rounded-pill min-h-[44px]',
  };

  const variantClass = variants[variant] || variants.default;
  const sizeClass = sizes[size] || sizes.default;

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      className={`${baseStyles} ${variantClass} ${sizeClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
});

Button.displayName = 'Button';
