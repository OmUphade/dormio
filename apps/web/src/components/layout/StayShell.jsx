'use client';
import React from 'react';
import Link from 'next/link';

/**
 * StayShell App Shell (Resident Hub)
 * Top property header + responsive bottom tab navigation bar for resident mobile ergonomics.
 */
export function StayShell({ propertyName = 'Greenview Residency', activeTab = 'home', children }) {
  const tabs = [
    {
      id: 'home',
      label: 'My Stay',
      href: '#',
      icon: (
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
          />
        </svg>
      ),
    },
    {
      id: 'rent',
      label: 'Rent & Dues',
      href: '#',
      icon: (
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
          />
        </svg>
      ),
    },
    {
      id: 'mess',
      label: 'Meals',
      href: '#',
      icon: (
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
          />
        </svg>
      ),
    },
    {
      id: 'pass',
      label: 'QR Pass',
      href: '#',
      icon: (
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"
          />
        </svg>
      ),
    },
    {
      id: 'support',
      label: 'Complaints',
      href: '#',
      icon: (
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
          />
        </svg>
      ),
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-foreground pb-20 md:pb-0">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-white px-4 py-3 shadow-sm">
        <div className="container-page flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-pill bg-primary/10 text-primary flex items-center justify-center font-bold">
              D
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Resident Stay</p>
              <h1 className="font-heading text-sm font-bold text-foreground">{propertyName}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-pill bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
              Room 204 · Bed A
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 container-page py-6">{children}</main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Resident Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-white shadow-lg md:hidden"
      >
        <div className="grid grid-cols-5 h-16">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                  isActive ? 'text-primary font-semibold' : 'text-slate-500 hover:text-foreground'
                }`}
              >
                {tab.icon}
                <span className="text-xs leading-tight">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default StayShell;
