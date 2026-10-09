'use client';
import React, { useState } from 'react';

/**
 * Dormio Tabs Primitive (restyled from shadcn structure)
 * Accessible tab navigation supporting 'pill' and 'line' styles.
 */
export function Tabs({
  defaultValue,
  value: controlledValue,
  onValueChange,
  tabs = [],
  variant = 'pill',
  className = '',
}) {
  const [activeTab, setActiveTab] = useState(defaultValue || tabs[0]?.value);
  const currentTab = controlledValue !== undefined ? controlledValue : activeTab;

  function handleSelect(val) {
    if (controlledValue === undefined) setActiveTab(val);
    onValueChange?.(val);
  }

  return (
    <div className={`w-full ${className}`}>
      <div
        role="tablist"
        className={`flex ${
          variant === 'pill'
            ? 'p-1 bg-muted rounded-pill gap-1 inline-flex'
            : 'border-b border-border gap-6 flex'
        }`}
      >
        {tabs.map((tab) => {
          const isSelected = currentTab === tab.value;
          return (
            <button
              key={tab.value}
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSelect(tab.value)}
              className={`text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                variant === 'pill'
                  ? `px-4 py-2 rounded-pill min-h-[36px] ${
                      isSelected
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-slate-600 hover:text-foreground'
                    }`
                  : `pb-3 pt-1 border-b-2 min-h-[44px] ${
                      isSelected
                        ? 'border-primary text-primary'
                        : 'border-transparent text-slate-500 hover:text-foreground'
                    }`
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div className="mt-4">{tabs.find((t) => t.value === currentTab)?.content}</div>
    </div>
  );
}
