import React from 'react';

/**
 * Dormio KpiStrip Component
 * Summary metric cards with domain module colors (hostel, mess, payment, security), trends, and clean borders.
 */
export function KpiStrip({ items = [] }) {
  const moduleBorderColors = {
    hostel: 'border-l-primary',
    mess: 'border-l-mess',
    payment: 'border-l-payment',
    security: 'border-l-security',
    default: 'border-l-slate-400',
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
      {items.map((item, idx) => {
        const borderClass = moduleBorderColors[item.module] || moduleBorderColors.default;
        const isPositive = item.trend?.startsWith('+');

        return (
          <div
            key={idx}
            className={`rounded-lg border border-border bg-white p-5 shadow-sm border-l-4 ${borderClass} transition-shadow hover:shadow-md`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {item.title}
              </span>
              {item.icon && <span className="text-lg">{item.icon}</span>}
            </div>

            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-heading text-2xl font-bold text-foreground">{item.value}</span>
              {item.trend && (
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded-pill ${
                    isPositive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                  }`}
                >
                  {item.trend}
                </span>
              )}
            </div>

            {item.description && <p className="mt-1 text-xs text-slate-500">{item.description}</p>}
          </div>
        );
      })}
    </div>
  );
}

export default KpiStrip;
