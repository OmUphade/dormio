'use client';
import React from 'react';

/**
 * Dormio Chips Component
 * Interactive selection chips / filter pills with active state and count badges.
 */
export function Chips({ items = [], selected = [], onToggle, multiSelect = true, className = '' }) {
  function handleClick(val) {
    if (!onToggle) return;
    if (multiSelect) {
      if (selected.includes(val)) {
        onToggle(selected.filter((item) => item !== val));
      } else {
        onToggle([...selected, val]);
      }
    } else {
      onToggle(val === selected[0] ? [] : [val]);
    }
  }

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {items.map((item) => {
        const val = typeof item === 'string' ? item : item.value || item.id;
        const label = typeof item === 'string' ? item : item.label || item.name;
        const count = typeof item === 'object' ? item.count : undefined;
        const isSelected = selected.includes(val);

        return (
          <button
            key={val}
            type="button"
            onClick={() => handleClick(val)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-pill text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary min-h-[36px] ${
              isSelected
                ? 'bg-primary text-white shadow-sm'
                : 'bg-white text-slate-700 border border-slate-300 hover:border-primary hover:bg-muted/50'
            }`}
          >
            <span>{label}</span>
            {count !== undefined && (
              <span
                className={`ml-1 px-1.5 py-0.5 rounded-pill text-xs ${
                  isSelected ? 'bg-orange-800 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default Chips;
