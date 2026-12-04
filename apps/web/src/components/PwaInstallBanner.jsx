// ui-spec: design-system/dormio/pages/offline-pwa.md
'use client';

import React, { useState, useEffect } from 'react';
import { DownloadSimple, Bell, X } from '@phosphor-icons/react';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default function PwaInstallBanner() {
  const [installPrompt, setInstallPrompt] = useState(null);
  const [pushSupported, setPushSupported] = useState(false);
  const [pushStatus, setPushStatus] = useState('default');
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isOfflineRoute = window.location.pathname === '/~offline' || !navigator.onLine;
    const isDismissed = sessionStorage.getItem('DORMIO_PWA_BANNER_DISMISSED') === '1';
    if (isDismissed || isOfflineRoute) {
      setDismissed(true);
    }

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    if ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window) {
      setPushSupported(true);
      setPushStatus(Notification.permission);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const handleEnablePush = async () => {
    if (!pushSupported) return;
    try {
      const permission = await Notification.requestPermission();
      setPushStatus(permission);
      if (permission !== 'granted') return;

      const keyRes = await fetch('/api/v1/communication/push/vapid-public-key');
      if (!keyRes.ok) return;
      const { publicKey } = await keyRes.json();
      if (!publicKey) return;

      const reg = await navigator.serviceWorker.ready;
      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });

      await fetch('/api/v1/communication/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription }),
      });
    } catch {
      // Non-blocking opt-in flow
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('DORMIO_PWA_BANNER_DISMISSED', '1');
    }
  };

  const canPromptInstall = Boolean(installPrompt);
  const canRequestPush = pushSupported && pushStatus === 'default';

  if (dismissed || (!canPromptInstall && !canRequestPush)) {
    return null;
  }

  return (
    <aside
      aria-label="Install Dormio App or Enable Alerts"
      className="fixed bottom-4 right-4 left-4 sm:left-auto sm:max-w-md z-40 bg-card border border-border rounded-lg shadow-lg p-4 flex items-start justify-between gap-3"
    >
      <div className="space-y-2 flex-1">
        <div className="text-sm font-heading font-bold text-foreground">
          Install Dormio PWA &amp; Alerts
        </div>
        <p className="text-xs text-muted-foreground">
          Get instant emergency alerts, offline QR gate pass, and cached hostel menus.
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {installPrompt && (
            <button
              type="button"
              onClick={handleInstall}
              className="min-h-11 px-3.5 py-2 rounded-md bg-primary text-primary-foreground hover:bg-secondary text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <DownloadSimple size={16} />
              <span>Install App</span>
            </button>
          )}
          {pushSupported && pushStatus === 'default' && (
            <button
              type="button"
              onClick={handleEnablePush}
              className="min-h-11 px-3.5 py-2 rounded-md bg-muted border border-border text-foreground hover:bg-card text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Bell size={16} className="text-warning" />
              <span>Enable Push Alerts</span>
            </button>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Dismiss PWA install prompt"
        className="min-h-11 min-w-11 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
      >
        <X size={18} />
      </button>
    </aside>
  );
}
