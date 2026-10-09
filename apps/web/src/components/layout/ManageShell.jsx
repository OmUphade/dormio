'use client';
import React, { useState } from 'react';
import Link from 'next/link';

/**
 * ManageShell App Shell (Property Operator Console)
 * Desktop sidebar navigation with mobile drawer; occupancy counters, property switcher.
 */
export function ManageShell({
  propertyName = 'Greenview Residency',
  activeItem = 'overview',
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'residents', label: 'Residents', icon: '👥' },
    { id: 'bookings', label: 'Bookings & Leads', icon: '📋' },
    { id: 'rooms', label: 'Rooms & Beds', icon: '🛏️' },
    { id: 'rent', label: 'Rent Ledger', icon: '💳' },
    { id: 'complaints', label: 'Complaints SLA', icon: '🛠️' },
    { id: 'mess', label: 'Mess & Food', icon: '🍲' },
    { id: 'security', label: 'Security & Gate', icon: '🛡️' },
    { id: 'settings', label: 'Property Settings', icon: '⚙️' },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 text-foreground font-body">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-border bg-white p-4 shrink-0 shadow-sm">
        <div className="flex items-center gap-3 px-2 py-3 border-b border-border">
          <div className="h-9 w-9 rounded-pill bg-primary text-white flex items-center justify-center font-bold">
            D
          </div>
          <div>
            <h2 className="font-heading text-sm font-bold leading-tight">{propertyName}</h2>
            <p className="text-xs text-slate-500">Operator Console</p>
          </div>
        </div>

        <nav aria-label="Operator Navigation" className="mt-6 flex-1 space-y-1">
          {navItems.map((item) => {
            const isActive = activeItem === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`flex w-full items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors min-h-[44px] ${
                  isActive
                    ? 'bg-primary/10 text-primary font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-foreground'
                }`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 bg-muted rounded-md text-xs text-slate-600 mt-auto">
          <p className="font-semibold text-foreground">Occupancy: 94%</p>
          <p className="mt-0.5">38 of 40 beds occupied</p>
        </div>
      </aside>

      {/* Main Content Pane */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-white px-6">
          <h1 className="font-heading text-lg font-bold text-foreground capitalize">
            {activeItem}
          </h1>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center px-2.5 py-1 rounded-pill text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              CCTV Online
            </span>
            <div className="h-9 w-9 rounded-pill bg-slate-200 text-slate-700 flex items-center justify-center text-sm font-semibold">
              RK
            </div>
          </div>
        </header>

        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}

export default ManageShell;
