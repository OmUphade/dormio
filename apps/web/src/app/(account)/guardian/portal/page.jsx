// ui-spec: design-system/dormio/pages/guardian-portal.md
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  UserCheck,
  ShieldCheck,
  Clock,
  Receipt,
  Phone,
  CheckCircle,
  XCircle,
  MapPin,
  Calendar,
  Download,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';

export default function GuardianPortalPage() {
  const [outpassDecision, setOutpassDecision] = useState(null);
  const [downloadNotice, setDownloadNotice] = useState(null);

  const ward = {
    name: 'Aarav Sharma',
    property: 'Stanza Living Hinjawadi Grand',
    address: 'Phase 1, Hinjawadi, Pune - 411057',
    room: 'Room 304 (Bed B)',
    wardenName: 'Mr. Ramesh Joshi',
    wardenPhone: '+91 98200 11223',
    currentStatus: outpassDecision === 'APPROVED' ? 'ON_APPROVED_LEAVE' : 'INSIDE_HOSTEL',
  };

  const pendingOutpass = {
    id: 'OUT-991',
    purpose: 'Weekend Family Function (Cousin Marriage)',
    destination: 'Nashik, Maharashtra',
    departureTime: 'Friday, 22 Nov 2026, 04:00 PM',
    expectedReturn: 'Sunday, 24 Nov 2026, 08:00 PM',
    modeOfTravel: 'Train (Panchavati Express)',
    emergencyContact: '+91 98200 11223',
  };

  const gateActivity = [
    {
      id: 'g-1',
      date: 'Today, 20 Nov 2026',
      time: '07:15 PM',
      direction: 'ENTRY',
      status: 'NORMAL',
      verdict: 'Inside Hostel Premises',
    },
    {
      id: 'g-2',
      date: 'Today, 20 Nov 2026',
      time: '08:30 AM',
      direction: 'EXIT',
      status: 'NORMAL',
      verdict: 'Left for College Classes',
    },
    {
      id: 'g-3',
      date: 'Yesterday, 19 Nov 2026',
      time: '09:20 PM',
      direction: 'ENTRY',
      status: 'NORMAL',
      verdict: 'Returned before 10 PM Curfew',
    },
  ];

  const receipts = [
    {
      id: 'inv-nov-2026',
      month: 'November 2026',
      amountPaise: 850000,
      paidAt: '03 Nov 2026',
      status: 'PAID',
      receiptNo: 'REC-STANZA-2026-11-094',
    },
    {
      id: 'inv-oct-2026',
      month: 'October 2026',
      amountPaise: 850000,
      paidAt: '04 Oct 2026',
      status: 'PAID',
      receiptNo: 'REC-STANZA-2026-10-081',
    },
  ];

  const handleOutpassAction = (decision) => {
    setOutpassDecision(decision);
  };

  const handleDownloadReceipt = (receiptNo) => {
    setDownloadNotice(`Downloading official stamped receipt ${receiptNo}...`);
    setTimeout(() => setDownloadNotice(null), 3000);
  };

  return (
    <div className="min-h-screen bg-sand-canvas text-slate-navy pb-16">
      {/* Header Bar */}
      <div className="bg-surface border-b border-warm-border sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-mint-leaf/10 text-mint-leaf border border-mint-leaf/20">
                Peace of Mind
              </span>
              <span className="text-xs text-slate-muted">Guardian Portal</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-heading font-bold text-slate-navy mt-1">
              Student Ward Status: {ward.name}
            </h1>
          </div>

          <a
            href={`tel:${ward.wardenPhone}`}
            className="px-3.5 py-2 bg-sand-canvas hover:bg-warm-border border border-warm-border rounded-lg text-xs font-semibold text-slate-navy flex items-center gap-1.5 transition-colors self-start sm:self-auto"
          >
            <Phone className="w-4 h-4 text-terracotta" />
            <span>Call Hostel Warden ({ward.wardenName})</span>
          </a>
        </div>
      </div>

      {downloadNotice && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 mt-4">
          <div className="p-3 bg-mint-leaf/10 border border-mint-leaf/20 rounded-lg text-sm text-mint-leaf font-medium flex items-center justify-between">
            <span>{downloadNotice}</span>
            <CheckCircle className="w-4 h-4" />
          </div>
        </div>
      )}

      <div className="max-w-5xl mx-auto px-4 sm:px-6 mt-6 space-y-6">
        {/* Ward Overview Hero Banner */}
        <div className="p-6 bg-surface rounded-xl border border-warm-border shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-heading font-bold text-slate-navy">{ward.name}</h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-mint-leaf/10 text-mint-leaf border border-mint-leaf/20">
                {ward.currentStatus === 'INSIDE_HOSTEL'
                  ? 'Inside Hostel Premises'
                  : 'On Approved Leave'}
              </span>
            </div>
            <div className="text-xs text-slate-muted flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-slate-muted" />
              <span>
                {ward.property} • {ward.room}
              </span>
            </div>
            <p className="text-xs text-slate-muted">{ward.address}</p>
          </div>

          <div className="text-right sm:border-l sm:border-warm-border sm:pl-6 text-xs text-slate-muted space-y-1">
            <div>
              Curfew Time: <strong className="text-slate-navy font-bold">10:00 PM Daily</strong>
            </div>
            <div>
              Warden Helpline:{' '}
              <strong className="text-slate-navy font-bold">{ward.wardenPhone}</strong>
            </div>
          </div>
        </div>

        {/* Urgent Outpass Consent Banner */}
        {pendingOutpass && !outpassDecision && (
          <div className="p-6 bg-surface rounded-xl border-2 border-food-amber shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-food-amber" />
                <h3 className="text-base font-heading font-bold text-slate-navy">
                  Leave / Outpass Request Awaiting Your Consent
                </h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-food-amber/10 text-food-amber">
                Requires Parent Approval
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-sand-canvas p-4 rounded-lg border border-warm-border">
              <div>
                <span className="text-slate-muted">Purpose: </span>
                <strong className="text-slate-navy">{pendingOutpass.purpose}</strong>
              </div>
              <div>
                <span className="text-slate-muted">Destination: </span>
                <strong className="text-slate-navy">{pendingOutpass.destination}</strong>
              </div>
              <div>
                <span className="text-slate-muted">Departure: </span>
                <strong className="text-slate-navy">{pendingOutpass.departureTime}</strong>
              </div>
              <div>
                <span className="text-slate-muted">Expected Return: </span>
                <strong className="text-slate-navy">{pendingOutpass.expectedReturn}</strong>
              </div>
              <div>
                <span className="text-slate-muted">Mode of Travel: </span>
                <strong className="text-slate-navy">{pendingOutpass.modeOfTravel}</strong>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                onClick={() => handleOutpassAction('APPROVED')}
                className="w-full sm:w-auto px-5 py-2.5 bg-mint-leaf hover:bg-mint-leaf/90 text-white font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-sm"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Approve Leave (1-Tap Consent)</span>
              </button>
              <button
                onClick={() => handleOutpassAction('REJECTED')}
                className="w-full sm:w-auto px-5 py-2.5 bg-sand-canvas hover:bg-warm-border text-destructive font-semibold text-xs rounded-lg border border-destructive/20 transition-colors flex items-center justify-center gap-1.5"
              >
                <XCircle className="w-4 h-4" />
                <span>Decline Request</span>
              </button>
            </div>
          </div>
        )}

        {outpassDecision && (
          <div className="p-4 bg-mint-leaf/10 border border-mint-leaf/20 rounded-xl text-xs font-medium text-mint-leaf flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4" />
              <span>
                You have <strong>{outpassDecision.toLowerCase()}</strong> this outpass request.
                Notification sent to Warden.
              </span>
            </span>
            <button
              onClick={() => setOutpassDecision(null)}
              className="text-xs text-slate-muted hover:underline"
            >
              Undo
            </button>
          </div>
        )}

        {/* 2-Column Split: Gate Activity & Payment Receipts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left: Gate Activity Timeline */}
          <div className="bg-surface rounded-xl border border-warm-border shadow-sm p-6 space-y-4">
            <h3 className="text-base font-heading font-bold text-slate-navy flex items-center gap-2">
              <Clock className="w-4 h-4 text-action-blue" />
              <span>Gate Scan & Curfew History</span>
            </h3>

            <div className="space-y-3">
              {gateActivity.map((log) => (
                <div
                  key={log.id}
                  className="p-3 bg-sand-canvas rounded-lg border border-warm-border flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-navy">{log.verdict}</div>
                    <div className="text-slate-muted mt-0.5">
                      {log.date} at {log.time}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded font-bold text-xs ${
                      log.direction === 'ENTRY'
                        ? 'bg-mint-leaf/10 text-mint-leaf'
                        : 'bg-action-blue/10 text-action-blue'
                    }`}
                  >
                    {log.direction}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Rent Receipts & Financials */}
          <div className="bg-surface rounded-xl border border-warm-border shadow-sm p-6 space-y-4">
            <h3 className="text-base font-heading font-bold text-slate-navy flex items-center gap-2">
              <Receipt className="w-4 h-4 text-teal-payment" />
              <span>Rent Receipts & Tax Proofs</span>
            </h3>

            <div className="space-y-3">
              {receipts.map((rec) => (
                <div
                  key={rec.id}
                  className="p-3 bg-sand-canvas rounded-lg border border-warm-border flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-navy">
                      {rec.month} Rent: ₹{(rec.amountPaise / 100).toLocaleString('en-IN')}
                    </div>
                    <div className="text-slate-muted mt-0.5">
                      Paid on {rec.paidAt} • {rec.receiptNo}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDownloadReceipt(rec.receiptNo)}
                    className="p-2 bg-surface hover:bg-warm-border border border-warm-border rounded text-action-blue transition-colors"
                    title="Download Official PDF Receipt"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="p-3 bg-sand-canvas rounded-lg border border-warm-border text-xs text-slate-muted">
              Security Deposit of <strong>₹17,000</strong> is safely held in property ledger,
              refundable upon completion of stay agreement.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
