// ui-spec: design-system/dormio/pages/offline-pwa.md
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { WifiSlash, ArrowClockwise, QrCode, Bell, ShieldCheck } from '@phosphor-icons/react';

export default function OfflineFallbackPage() {
  const [checking, setChecking] = useState(false);

  const handleRetry = () => {
    setChecking(true);
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
    setTimeout(() => setChecking(false), 1200);
  };

  return (
    <div className="min-h-screen bg-canvas text-foreground flex items-center justify-center p-4">
      <main className="w-full max-w-xl bg-card border border-border rounded-arch shadow-md p-6 sm:p-8 text-center space-y-6">
        <div className="w-16 h-16 mx-auto rounded-lg bg-muted border border-border flex items-center justify-center text-primary">
          <WifiSlash size={32} weight="bold" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-heading font-bold text-foreground">
            You are currently offline
          </h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Dormio has saved your core offline tools on this device. You can still view your cached
            QR pass, notices, and queue gate scans until signal returns.
          </p>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleRetry}
            className="min-h-11 px-6 py-2.5 rounded-pill bg-primary text-primary-foreground hover:bg-secondary text-sm font-semibold transition-colors inline-flex items-center gap-2"
          >
            <ArrowClockwise size={18} />
            <span>{checking ? 'Checking connection...' : 'Retry Connection'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-border text-left">
          <Link
            href="/stay"
            className="min-h-11 p-3.5 rounded-md bg-muted border border-border hover:border-primary transition-colors block space-y-1"
          >
            <QrCode size={20} className="text-primary" />
            <div className="text-sm font-bold text-foreground">My Stay &amp; QR</div>
            <div className="text-xs text-muted-foreground">Cached pass &amp; today menu</div>
          </Link>

          <Link
            href="/stay/notices"
            className="min-h-11 p-3.5 rounded-md bg-muted border border-border hover:border-primary transition-colors block space-y-1"
          >
            <Bell size={20} className="text-warning" />
            <div className="text-sm font-bold text-foreground">Cached Notices</div>
            <div className="text-xs text-muted-foreground">Hostel circulars offline</div>
          </Link>

          <Link
            href="/guard/scan"
            className="min-h-11 p-3.5 rounded-md bg-muted border border-border hover:border-primary transition-colors block space-y-1"
          >
            <ShieldCheck size={20} className="text-security" />
            <div className="text-sm font-bold text-foreground">Guard Queue</div>
            <div className="text-xs text-muted-foreground">Offline gate scan buffer</div>
          </Link>
        </div>
      </main>
    </div>
  );
}
