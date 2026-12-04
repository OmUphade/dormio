// ui-spec: design-system/dormio/pages/legal-privacy.md
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { ShieldCheck, DownloadSimple, Trash, CheckCircle, Warning } from '@phosphor-icons/react';

const RETENTION_ROWS = [
  {
    category: 'Gate Entry/Exit Logs',
    window: '365 days',
    purpose: 'Curfew safety, visitor security, and guardian entry alerts',
  },
  {
    category: 'CCTV Camera Snapshots (Edge Triggered)',
    window: '7 days (no continuous video stored)',
    purpose: 'Time-bounded incident verification only',
  },
  {
    category: 'AI Assistant Chat & Action Audit Logs',
    window: '90 days',
    purpose: 'Prompt safety monitoring and action traceability',
  },
  {
    category: 'Expired Session & Reset Tokens',
    window: '30 days',
    purpose: 'Account security and abuse prevention',
  },
  {
    category: 'UPI Payment Receipts & Deposit Ledger',
    window: '8 years (anonymized after account erasure)',
    purpose: 'Indian accounting and financial dispute records',
  },
];

export default function PrivacyPage() {
  const [consents, setConsents] = useState({
    CORE_SERVICE: true,
    GUARDIAN_COMMUNICATIONS: true,
    AI_ASSISTANT: true,
    MARKETING_UPDATES: false,
  });
  const [isMinor, setIsMinor] = useState(false);
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const [confirmPhrase, setConfirmPhrase] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/api/v1/privacy/consents')
      .then((r) => {
        if (r.ok) {
          setIsSignedIn(true);
          return r.json();
        }
        return null;
      })
      .then((data) => {
        if (!data?.consents?.length) return;
        const map = { ...consents };
        for (const item of data.consents) {
          map[item.purpose] = Boolean(item.granted);
          if (item.isMinor) {
            setIsMinor(true);
            if (item.guardianName) setGuardianName(item.guardianName);
            if (item.guardianPhone) setGuardianPhone(item.guardianPhone);
          }
        }
        setConsents(map);
      })
      .catch(() => null);
  }, []);

  const saveConsents = async (e) => {
    e.preventDefault();
    setStatusMessage('');
    setErrorMessage('');
    setBusy(true);
    try {
      const payload = {
        isMinor,
        ...(isMinor ? { guardianName, guardianPhone } : {}),
        consents: Object.entries(consents).map(([purpose, granted]) => ({
          purpose,
          granted,
          policyVersion: '2026-12-v1',
        })),
      };
      const res = await fetch('/api/v1/privacy/consents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok)
        throw new Error(json.detail || json.message || 'Could not update consent settings');
      setStatusMessage('DPDP consent preferences saved with timestamp.');
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleExport = async () => {
    setErrorMessage('');
    setStatusMessage('');
    const res = await fetch('/api/v1/privacy/export');
    if (!res.ok) {
      setErrorMessage('Please sign in first to export your personal data bundle.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dormio-dpdp-export.json';
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage('Personal DPDP export downloaded as JSON.');
  };

  const handleErase = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setStatusMessage('');
    setBusy(true);
    try {
      const res = await fetch('/api/v1/privacy/delete-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: deleteReason, confirmPhrase }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || json.message || 'Erasure verification failed');
      setStatusMessage(
        'Your personal details have been anonymized and active sessions revoked under DPDP Section 12.'
      );
      setDeleteReason('');
      setConfirmPhrase('');
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-foreground flex flex-col">
      <Navbar />

      <div className="bg-card border-b border-border py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-pill bg-muted border border-border text-xs font-semibold text-primary">
              <ShieldCheck size={16} weight="bold" />
              <span>DPDP Act 2023 Aligned · Policy v2026-12-v1</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-heading font-bold text-foreground">
              Privacy Policy &amp; Data Rights
            </h1>
            <p className="text-sm text-muted-foreground max-w-2xl">
              How Dormio collects minimum necessary accommodation data, protects resident safety,
              and honors your Digital Personal Data Protection Act 2023 rights.
            </p>
          </div>
          <Link
            href="/terms"
            className="min-h-11 px-5 py-2.5 rounded-pill border border-border bg-muted hover:bg-card text-sm font-semibold text-foreground inline-flex items-center justify-center shrink-0"
          >
            Read Terms of Service
          </Link>
        </div>
      </div>

      <main className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1">
        <aside className="hidden lg:block lg:col-span-3">
          <nav
            aria-label="Privacy Policy Sections"
            className="sticky top-24 bg-card border border-border rounded-lg p-5 space-y-3 text-sm"
          >
            <div className="font-heading font-bold text-foreground">On This Page</div>
            <ul className="space-y-2 text-muted-foreground">
              <li>
                <a href="#collection" className="hover:text-primary">
                  1. Data Minimization &amp; Purpose
                </a>
              </li>
              <li>
                <a href="#minors" className="hover:text-primary">
                  2. Minors &amp; Guardian Consent
                </a>
              </li>
              <li>
                <a href="#cctv-ai" className="hover:text-primary">
                  3. CCTV &amp; AI Safeguards
                </a>
              </li>
              <li>
                <a href="#retention" className="hover:text-primary">
                  4. Data Retention Schedule
                </a>
              </li>
              <li>
                <a href="#rights" className="hover:text-primary">
                  5. Export &amp; Erasure Controls
                </a>
              </li>
            </ul>
          </nav>
        </aside>

        <div className="lg:col-span-9 space-y-8">
          <section
            id="collection"
            className="bg-card border border-border rounded-lg p-6 sm:p-8 space-y-3"
          >
            <h2 className="text-xl font-heading font-bold text-foreground">
              1. Data Minimization &amp; Purpose Limitation
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Public marketplace discovery exposes only approved property metadata via the{' '}
              <code className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">
                listing_public
              </code>{' '}
              view. Resident identities, phone numbers, rent ledgers, gate scans, and KYC documents
              remain isolated inside property and organization tenancy boundaries.
            </p>
          </section>

          <section
            id="minors"
            className="bg-card border border-border rounded-lg p-6 sm:p-8 space-y-3"
          >
            <h2 className="text-xl font-heading font-bold text-foreground">
              2. Residents Under 18 &amp; Verifiable Guardian Consent
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Under Section 9 of the DPDP Act 2023, students under 18 require verified parent or
              legal guardian consent before enabling hostel stay activation, outpass workflows, or
              late-entry notifications. Dormio performs zero behavioral profiling or targeted
              advertising on minors.
            </p>
          </section>

          <section
            id="cctv-ai"
            className="bg-card border border-border rounded-lg p-6 sm:p-8 space-y-3"
          >
            <h2 className="text-xl font-heading font-bold text-foreground">
              3. CCTV Metadata-Only &amp; Local AI Guarantees
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Dormio never makes hostel CCTV streams public and never stores continuous video.
              Authorized Warden or Guard live views require explicit feature enablement and record
              an audit log entry. Personal resident data queried in the Dormio Assistant stays local
              and is never transmitted to third-party cloud LLM providers.
            </p>
          </section>

          <section
            id="retention"
            className="bg-card border border-border rounded-lg p-6 sm:p-8 space-y-4"
          >
            <h2 className="text-xl font-heading font-bold text-foreground">
              4. Automated Data Retention Schedule
            </h2>
            <div className="overflow-x-auto border border-border rounded-md">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted border-b border-border text-foreground font-semibold">
                  <tr>
                    <th className="py-3 px-4">Data Category</th>
                    <th className="py-3 px-4">Retention Window</th>
                    <th className="py-3 px-4">Legal / Operational Basis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-muted-foreground">
                  {RETENTION_ROWS.map((row) => (
                    <tr key={row.category}>
                      <td className="py-3 px-4 font-medium text-foreground">{row.category}</td>
                      <td className="py-3 px-4">{row.window}</td>
                      <td className="py-3 px-4">{row.purpose}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section
            id="rights"
            className="bg-card border border-border rounded-lg p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-heading font-bold text-foreground">
                  5. Exercise Your DPDP Rights
                </h2>
                <p className="text-sm text-muted-foreground">
                  Manage consent preferences, download a JSON copy of your records, or request
                  account erasure.
                </p>
              </div>
              {!isSignedIn && (
                <Link
                  href="/login"
                  className="min-h-11 px-4 py-2 rounded-pill bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center justify-center"
                >
                  Sign In to Manage Data
                </Link>
              )}
            </div>

            {statusMessage && (
              <div className="p-3.5 rounded-md bg-muted border border-mess text-sm text-foreground flex items-center gap-2">
                <CheckCircle size={18} className="text-mess shrink-0" />
                <span>{statusMessage}</span>
              </div>
            )}
            {errorMessage && (
              <div className="p-3.5 rounded-md bg-muted border border-destructive text-sm text-destructive flex items-center gap-2">
                <Warning size={18} className="shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={saveConsents} className="space-y-4 border-t border-border pt-5">
              <div className="font-semibold text-sm text-foreground">Consent Preferences</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  ['CORE_SERVICE', 'Core Booking, Rent & Stay Operations'],
                  ['GUARDIAN_COMMUNICATIONS', 'Guardian Outpass & Curfew Alerts'],
                  ['AI_ASSISTANT', 'Stay Assistant (Property-Scoped RAG)'],
                  ['MARKETING_UPDATES', 'Optional Locality Updates'],
                ].map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center gap-3 p-3 rounded-md bg-muted border border-border text-sm cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={consents[key]}
                      onChange={(e) => setConsents({ ...consents, [key]: e.target.checked })}
                      className="h-4 w-4 rounded border-border text-primary"
                    />
                    <span className="text-foreground">{label}</span>
                  </label>
                ))}
              </div>

              <label className="flex items-center gap-2 text-sm text-foreground pt-1">
                <input
                  type="checkbox"
                  checked={isMinor}
                  onChange={(e) => setIsMinor(e.target.checked)}
                  className="h-4 w-4 rounded border-border text-primary"
                />
                <span>Resident is under 18 (requires guardian verification details)</span>
              </label>

              {isMinor && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Guardian Full Name"
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    required
                    className="min-h-11 px-3 py-2 rounded-md border border-border bg-canvas text-sm text-foreground"
                  />
                  <input
                    type="tel"
                    placeholder="Guardian Phone (+91...)"
                    value={guardianPhone}
                    onChange={(e) => setGuardianPhone(e.target.value)}
                    required
                    className="min-h-11 px-3 py-2 rounded-md border border-border bg-canvas text-sm text-foreground"
                  />
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={busy}
                  className="min-h-11 px-5 py-2.5 rounded-pill bg-primary hover:bg-secondary text-primary-foreground text-sm font-semibold transition-colors"
                >
                  Save Consent Preferences
                </button>
                <button
                  type="button"
                  onClick={handleExport}
                  className="min-h-11 px-5 py-2.5 rounded-pill border border-border bg-muted hover:bg-card text-foreground text-sm font-semibold inline-flex items-center gap-2"
                >
                  <DownloadSimple size={18} />
                  <span>Download My Data (JSON)</span>
                </button>
              </div>
            </form>

            <form
              onSubmit={handleErase}
              className="border-t border-border pt-6 space-y-3"
              aria-label="Account Erasure Request"
            >
              <div className="font-semibold text-sm text-destructive flex items-center gap-2">
                <Trash size={18} />
                <span>Request Right to Erasure (DPDP Section 12)</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Anonymizes your profile, revokes active sessions and notifications, and clears
                guardian/contact PII while preserving statutory UPI payment ledger references.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Reason for leaving / erasure"
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  required
                  minLength={5}
                  className="min-h-11 px-3 py-2 rounded-md border border-border bg-canvas text-sm text-foreground"
                />
                <input
                  type="text"
                  placeholder='Type "ERASE MY DATA" to confirm'
                  value={confirmPhrase}
                  onChange={(e) => setConfirmPhrase(e.target.value)}
                  required
                  className="min-h-11 px-3 py-2 rounded-md border border-border bg-canvas text-sm text-foreground"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="min-h-11 px-5 py-2.5 rounded-pill bg-destructive text-on-destructive text-sm font-semibold hover:opacity-90"
              >
                Erase My Personal Data
              </button>
            </form>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
