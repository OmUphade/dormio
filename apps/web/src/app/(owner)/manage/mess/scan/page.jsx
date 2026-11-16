// ui-spec: design-system/dormio/pages/mess-counter-scan.md
'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import {
  QrCode,
  CheckCircle,
  WarningCircle,
  Clock,
  ArrowLeft,
  ForkKnife,
  User,
  ShieldCheck,
  MagnifyingGlass,
  ArrowClockwise,
} from '@phosphor-icons/react';

const MEALS = ['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER'];

export default function MessCounterScanPage() {
  const [selectedMeal, setSelectedMeal] = useState('LUNCH');
  const [tokenInput, setTokenInput] = useState('');
  const [verdict, setVerdict] = useState(null); // { status: 'APPROVED' | 'DUPLICATE' | 'ERROR', resident, message, remaining }
  const [recentScans, setRecentScans] = useState([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const propertyId = 'default-mess-01';

  useEffect(() => {
    // Keep focus on scan input for hardware barcode/QR scanners
    inputRef.current?.focus();
  }, [verdict]);

  const handleScanSubmit = async (e) => {
    e?.preventDefault();
    const token = tokenInput.trim();
    if (!token) return;

    setLoading(true);
    setVerdict(null);

    try {
      const res = await fetch(`/api/v1/mess/${propertyId}/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          mealType: selectedMeal,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setVerdict({
          status: 'APPROVED',
          resident: data.scan?.resident?.name || 'Resident',
          message: 'Meal Claim Approved',
          remaining: data.scan?.remainingMeals,
          mealType: selectedMeal,
          time: new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        });

        // Prepend to recent scans feed
        setRecentScans((prev) => [
          {
            id: Date.now(),
            name: data.scan?.resident?.name || 'Resident',
            mealType: selectedMeal,
            time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
            status: 'APPROVED',
          },
          ...prev.slice(0, 9),
        ]);
      } else {
        const isDuplicate = res.status === 409 || data.error?.includes('already claimed');
        setVerdict({
          status: isDuplicate ? 'DUPLICATE' : 'ERROR',
          message: data.error || 'Invalid or Expired Scan',
          resident: 'Notice',
          mealType: selectedMeal,
        });
      }
    } catch (err) {
      setVerdict({
        status: 'ERROR',
        message: 'Scanner network error. Please retry.',
        resident: 'Connection Failed',
      });
    } finally {
      setLoading(false);
      setTokenInput('');
    }
  };

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Breadcrumb & Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <Link href="/manage/mess/menu" className="hover:text-primary flex items-center gap-1">
                <ArrowLeft size={12} />
                <span>Mess Console</span>
              </Link>
              <span>/</span>
              <span className="text-foreground font-semibold">Dining Counter Kiosk</span>
            </div>
            <h1 className="font-heading font-bold text-2xl sm:text-3xl text-foreground flex items-center gap-2">
              <QrCode size={28} className="text-primary" weight="bold" />
              <span>Counter Meal Scanner</span>
            </h1>
          </div>

          {/* Active Meal Type Pill Selector */}
          <div className="bg-card p-1.5 rounded-pill border border-border flex items-center gap-1 shadow-sm">
            {MEALS.map((meal) => (
              <button
                key={meal}
                type="button"
                onClick={() => {
                  setSelectedMeal(meal);
                  setVerdict(null);
                }}
                className={`px-3 py-1.5 rounded-pill text-xs font-bold transition-all ${
                  selectedMeal === meal
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {meal}
              </button>
            ))}
          </div>
        </div>

        {/* 2-Column Scanner Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Scanner Section (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Giant Scan Verdict Card */}
            <div
              className={`p-8 rounded-3xl border text-center transition-all min-h-72 flex flex-col items-center justify-center space-y-4 ${
                !verdict
                  ? 'bg-card border-border shadow-sm'
                  : verdict.status === 'APPROVED'
                    ? 'bg-muted border-mess shadow-md'
                    : 'bg-muted border-destructive shadow-md'
              }`}
            >
              {!verdict ? (
                <>
                  <div className="w-20 h-20 rounded-full bg-canvas border border-border flex items-center justify-center text-muted-foreground">
                    <QrCode size={44} />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-heading font-bold text-xl text-foreground">
                      Ready for Scan
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Position QR code in front of scanner or enter token code below.
                    </p>
                  </div>
                </>
              ) : verdict.status === 'APPROVED' ? (
                <>
                  <div className="w-20 h-20 rounded-full bg-mess text-card flex items-center justify-center shadow-sm">
                    <CheckCircle size={52} weight="fill" />
                  </div>
                  <div className="space-y-1">
                    <span className="px-3 py-1 rounded-pill bg-mess text-card text-xs font-bold uppercase tracking-wider">
                      {verdict.message}
                    </span>
                    <h2 className="font-heading font-bold text-2xl sm:text-3xl text-foreground">
                      {verdict.resident}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Slot: <strong className="text-foreground">{verdict.mealType}</strong> •
                      Remaining Balance: <strong className="text-mess">{verdict.remaining}</strong>
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-20 h-20 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shadow-sm">
                    <WarningCircle size={52} weight="fill" />
                  </div>
                  <div className="space-y-1">
                    <span className="px-3 py-1 rounded-pill bg-destructive text-destructive-foreground text-xs font-bold uppercase tracking-wider">
                      {verdict.status === 'DUPLICATE' ? 'Duplicate Claim Blocked' : 'Scan Rejected'}
                    </span>
                    <h3 className="font-heading font-bold text-xl text-foreground">
                      {verdict.message}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Each resident pass is strictly valid for 1 claim per meal slot per date.
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* Hardware / Barcode Scanner Input Form */}
            <form
              onSubmit={handleScanSubmit}
              className="p-4 bg-card rounded-2xl border border-border shadow-sm space-y-3"
            >
              <label htmlFor="token-scan-input" className="block text-xs font-bold text-foreground">
                Scanner Input (Barcode / QR wedge / Token Code)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="token-scan-input"
                  ref={inputRef}
                  type="text"
                  placeholder="Scan QR pass or enter resident ID / TOKEN-XXXX..."
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  disabled={loading}
                  autoComplete="off"
                  className="flex-1 bg-canvas border border-border rounded-xl px-4 py-3 text-sm font-mono text-foreground focus:outline-none focus:border-primary shadow-inner"
                />
                <button
                  type="submit"
                  disabled={loading || !tokenInput.trim()}
                  className="px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-secondary transition-colors disabled:opacity-50 shrink-0 shadow-sm"
                >
                  {loading ? 'Validating...' : 'Verify'}
                </button>
              </div>
            </form>
          </div>

          {/* Side Feed: Recent Scanned Residents (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-4 bg-muted rounded-2xl border border-border flex items-center justify-between">
              <div>
                <h3 className="font-heading font-bold text-sm text-foreground">
                  Today's Counter Activity
                </h3>
                <span className="text-xs text-muted-foreground">Live verification audit log</span>
              </div>
              <span className="px-2.5 py-1 rounded-pill bg-card border border-border text-xs font-bold text-foreground">
                {recentScans.length} Scanned
              </span>
            </div>

            <div className="bg-card rounded-2xl border border-border divide-y divide-border overflow-hidden shadow-sm">
              {recentScans.length > 0 ? (
                recentScans.map((s) => (
                  <div key={s.id} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-foreground font-bold">
                        {s.name.slice(0, 1)}
                      </div>
                      <div>
                        <div className="font-semibold text-foreground">{s.name}</div>
                        <span className="text-muted-foreground text-xs">{s.mealType} Pass</span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="font-mono text-xs text-muted-foreground block">
                        {s.time}
                      </span>
                      <span className="text-mess font-semibold flex items-center gap-1 justify-end">
                        <CheckCircle size={12} weight="fill" />
                        Approved
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-xs text-muted-foreground italic">
                  No scans recorded in this session yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
