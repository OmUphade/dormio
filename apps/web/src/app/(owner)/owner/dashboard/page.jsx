// ui-spec: design-system/dormio/pages/owner-dashboard.md
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users,
  Bed,
  CreditCard,
  AlertTriangle,
  CheckCircle,
  FileText,
  Clock,
  ArrowRight,
  Download,
  Building,
  TrendingUp,
  RefreshCw,
  PlusCircle,
  Check,
} from 'lucide-react';

export default function OwnerDashboardPage() {
  const [selectedPropertyId, setSelectedPropertyId] = useState('prop-stanza-grand');
  const [activeTab, setActiveTab] = useState('overview');
  const [verifiedUtrs, setVerifiedUtrs] = useState([]);
  const [exportNotice, setExportNotice] = useState(null);

  // Mock initial dashboard state matching service contract
  const kpis = {
    totalBeds: 51,
    occupiedBeds: 48,
    vacantBeds: 3,
    occupancyRate: 94,
    monthlyRentCollectedPaise: 38250000, // ₹3,82,500
    pendingDuesPaise: 2550000, // ₹25,500
    overdueCount: 3,
    newLeadsCount: 5,
    openComplaintsCount: 2,
  };

  const actionQueue = [
    {
      id: 'pay-1',
      invoiceId: 'inv-101',
      residentName: 'Aarav Sharma',
      roomNumber: '304',
      bedLabel: 'B',
      amountPaise: 850000,
      upiUtr: '432198765432',
      submittedAt: 'Today, 11:20 AM',
    },
    {
      id: 'pay-2',
      invoiceId: 'inv-102',
      residentName: 'Rohan Varma',
      roomNumber: '201',
      bedLabel: 'A',
      amountPaise: 950000,
      upiUtr: '987612345678',
      submittedAt: 'Today, 09:45 AM',
    },
    {
      id: 'pay-3',
      invoiceId: 'inv-103',
      residentName: 'Vikram Joshi',
      roomNumber: '105',
      bedLabel: 'C',
      amountPaise: 750000,
      upiUtr: '564738291029',
      submittedAt: 'Yesterday, 06:15 PM',
    },
  ];

  const floorMatrix = [
    { floor: 'Floor 1', total: 16, occupied: 15, available: 1, type: 'Triple Sharing' },
    { floor: 'Floor 2', total: 18, occupied: 18, available: 0, type: 'Double Sharing' },
    { floor: 'Floor 3', total: 17, occupied: 15, available: 2, type: 'Single Sharing' },
  ];

  const revenueTrend = [
    { month: 'Jun', amountPaise: 34000000, pct: 78 },
    { month: 'Jul', amountPaise: 35500000, pct: 82 },
    { month: 'Aug', amountPaise: 37000000, pct: 86 },
    { month: 'Sep', amountPaise: 38000000, pct: 90 },
    { month: 'Oct', amountPaise: 38250000, pct: 94 },
    { month: 'Nov', amountPaise: 39500000, pct: 96 },
  ];

  const handleVerifyPayment = (id) => {
    setVerifiedUtrs((prev) => [...prev, id]);
  };

  const handleDownloadReport = (type, format) => {
    setExportNotice(`Preparing ${type} (${format})... Download will start.`);
    setTimeout(() => {
      setExportNotice(null);
    }, 3000);
  };

  return (
    <div className="min-h-screen bg-sand-canvas text-slate-navy pb-16">
      {/* Header Bar */}
      <div className="bg-surface border-b border-warm-border sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-terracotta/10 text-terracotta border border-terracotta/20">
                Operator Console
              </span>
              <span className="text-xs text-slate-muted">P-04k</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-heading font-bold text-slate-navy mt-1">
              Stanza Living Grand — Command Center
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={selectedPropertyId}
              onChange={(e) => setSelectedPropertyId(e.target.value)}
              className="bg-sand-canvas border border-warm-border rounded-lg px-3 py-2 text-sm text-slate-navy focus:outline-none focus:ring-2 focus:ring-terracotta"
            >
              <option value="prop-stanza-grand">Stanza Living Hinjawadi Grand</option>
              <option value="prop-stanza-annex">Stanza Living Annex (Wing B)</option>
            </select>
            <Link
              href="/stay/notices"
              className="px-3 py-2 bg-sand-canvas hover:bg-warm-border text-slate-navy text-sm font-medium rounded-lg border border-warm-border flex items-center gap-1.5 transition-colors"
            >
              <FileText className="w-4 h-4 text-terracotta" />
              <span>Broadcast Notice</span>
            </Link>
          </div>
        </div>
      </div>

      {exportNotice && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="p-3 bg-action-blue/10 border border-action-blue/20 rounded-lg text-sm text-action-blue flex items-center justify-between">
            <span>{exportNotice}</span>
            <span className="text-xs font-semibold">RFC-4180 Format</span>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {/* KPI Strip (Top Row) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* KPI 1: Occupancy */}
          <div className="p-5 bg-surface rounded-xl border border-warm-border shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-muted uppercase tracking-wider">
                Occupancy
              </span>
              <div className="w-8 h-8 rounded-lg bg-terracotta/10 flex items-center justify-center text-terracotta">
                <Bed className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-heading font-bold text-slate-navy">
                {kpis.occupancyRate}%
              </span>
              <span className="text-xs text-mint-leaf font-medium">
                {kpis.occupiedBeds}/{kpis.totalBeds} Beds
              </span>
            </div>
            <div className="mt-2 w-full bg-sand-canvas rounded-full h-2 overflow-hidden border border-warm-border">
              <div
                className="bg-terracotta h-2 rounded-full"
                style={{ width: `${kpis.occupancyRate}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-muted">
              {kpis.vacantBeds} beds available for allotment
            </p>
          </div>

          {/* KPI 2: Rent Collected */}
          <div className="p-5 bg-surface rounded-xl border border-warm-border shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-muted uppercase tracking-wider">
                Monthly Rent
              </span>
              <div className="w-8 h-8 rounded-lg bg-teal-payment/10 flex items-center justify-center text-teal-payment">
                <CreditCard className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-heading font-bold text-slate-navy">
                ₹{(kpis.monthlyRentCollectedPaise / 100).toLocaleString('en-IN')}
              </span>
            </div>
            <p className="mt-2 text-xs text-mint-leaf flex items-center gap-1 font-medium">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>94% collected of total billable</span>
            </p>
            <p className="mt-1 text-xs text-slate-muted">Direct to bank via NPCI UPI</p>
          </div>

          {/* KPI 3: Pending Dues */}
          <div className="p-5 bg-surface rounded-xl border border-warm-border shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-muted uppercase tracking-wider">
                Pending Dues
              </span>
              <div className="w-8 h-8 rounded-lg bg-food-amber/10 flex items-center justify-center text-food-amber">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-heading font-bold text-slate-navy">
                ₹{(kpis.pendingDuesPaise / 100).toLocaleString('en-IN')}
              </span>
              <span className="text-xs text-destructive font-medium">
                {kpis.overdueCount} Overdue
              </span>
            </div>
            <div className="mt-2 flex gap-2">
              <Link
                href="/stay/rent"
                className="text-xs text-terracotta hover:underline font-medium flex items-center gap-1"
              >
                <span>View Rent Roll</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* KPI 4: Action Queue Count */}
          <div className="p-5 bg-surface rounded-xl border border-warm-border shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-muted uppercase tracking-wider">
                Action Needed
              </span>
              <div className="w-8 h-8 rounded-lg bg-destructive/10 flex items-center justify-center text-destructive">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-heading font-bold text-destructive">
                {actionQueue.length - verifiedUtrs.length}
              </span>
              <span className="text-xs text-slate-muted">tasks today</span>
            </div>
            <p className="mt-2 text-xs text-slate-muted">
              {actionQueue.length - verifiedUtrs.length} UTRs to verify · {kpis.openComplaintsCount}{' '}
              maintenance tickets
            </p>
          </div>
        </div>

        {/* Main 2-Column Command Workspace (65% / 35%) */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column (65% / 8 cols) */}
          <div className="lg:col-span-8 space-y-8">
            {/* Action Queue: Pending UTR Verifications */}
            <div className="bg-surface rounded-xl border border-warm-border shadow-sm p-6">
              <div className="flex items-center justify-between pb-4 border-b border-warm-border">
                <div>
                  <h2 className="text-lg font-heading font-bold text-slate-navy flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-teal-payment" />
                    <span>Priority Action Queue: UTR Verifications</span>
                  </h2>
                  <p className="text-xs text-slate-muted mt-0.5">
                    Match 12-digit bank reference against UPI statement. Never mark paid on claim
                    alone.
                  </p>
                </div>
                <span className="px-2.5 py-1 bg-food-amber/10 text-food-amber font-semibold text-xs rounded-full">
                  {actionQueue.length - verifiedUtrs.length} Pending
                </span>
              </div>

              <div className="mt-4 divide-y divide-warm-border">
                {actionQueue.map((item) => {
                  const isVerified = verifiedUtrs.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-navy text-sm">
                            {item.residentName}
                          </span>
                          <span className="text-xs px-2 py-0.5 rounded bg-sand-canvas text-slate-muted font-medium border border-warm-border">
                            Room {item.roomNumber} ({item.bedLabel})
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-muted">
                          <span>
                            Amount:{' '}
                            <strong className="text-slate-navy font-semibold">
                              ₹{(item.amountPaise / 100).toLocaleString('en-IN')}
                            </strong>
                          </span>
                          <span>•</span>
                          <span>
                            UTR:{' '}
                            <code className="bg-sand-canvas px-1.5 py-0.5 rounded border border-warm-border font-mono text-terracotta">
                              {item.upiUtr}
                            </code>
                          </span>
                          <span>•</span>
                          <span>{item.submittedAt}</span>
                        </div>
                      </div>

                      <div>
                        {isVerified ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-mint-leaf/10 text-mint-leaf font-semibold text-xs rounded-lg border border-mint-leaf/20">
                            <Check className="w-3.5 h-3.5" />
                            <span>Matched & Paid</span>
                          </span>
                        ) : (
                          <button
                            onClick={() => handleVerifyPayment(item.id)}
                            className="w-full sm:w-auto px-4 py-2 bg-teal-payment hover:bg-teal-payment/90 text-white font-medium text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                          >
                            <CheckCircle className="w-4 h-4" />
                            <span>Mark Verified (Match)</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 6-Month Revenue Progress & Benchmark Chart */}
            <div className="bg-surface rounded-xl border border-warm-border shadow-sm p-6">
              <div className="flex items-center justify-between pb-4 border-b border-warm-border">
                <div>
                  <h2 className="text-lg font-heading font-bold text-slate-navy flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-terracotta" />
                    <span>Revenue Trend & Target Performance</span>
                  </h2>
                  <p className="text-xs text-slate-muted mt-0.5">
                    Monthly rent collection progress versus capacity target
                  </p>
                </div>
                <span className="text-xs font-semibold text-slate-navy bg-sand-canvas px-2.5 py-1 rounded-lg border border-warm-border">
                  Last 6 Months
                </span>
              </div>

              {/* Accessible Bar Chart Visualization */}
              <div className="mt-6 space-y-4">
                {revenueTrend.map((row) => (
                  <div key={row.month} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-navy w-12">{row.month}</span>
                      <span className="text-slate-muted">
                        ₹{(row.amountPaise / 100).toLocaleString('en-IN')} ({row.pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-sand-canvas rounded-full h-3 overflow-hidden border border-warm-border">
                      <div
                        className="bg-terracotta h-3 rounded-full transition-all duration-300"
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Accessible tabular fallback per UI UX Pro Max */}
              <div className="mt-6 pt-4 border-t border-warm-border">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-muted">
                  Accessible Summary Table
                </span>
                <table className="w-full mt-2 text-xs text-left">
                  <thead>
                    <tr className="border-b border-warm-border text-slate-muted">
                      <th className="py-1">Month</th>
                      <th className="py-1">Collected (INR)</th>
                      <th className="py-1">Capacity %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-warm-border text-slate-navy">
                    {revenueTrend.map((r) => (
                      <tr key={r.month}>
                        <td className="py-1 font-medium">{r.month} 2026</td>
                        <td className="py-1">₹{(r.amountPaise / 100).toLocaleString('en-IN')}</td>
                        <td className="py-1 font-semibold text-mint-leaf">{r.pct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Column (35% / 4 cols) */}
          <div className="lg:col-span-4 space-y-8">
            {/* Floor Occupancy Breakdown */}
            <div className="bg-surface rounded-xl border border-warm-border shadow-sm p-6">
              <h2 className="text-base font-heading font-bold text-slate-navy flex items-center gap-2">
                <Building className="w-4 h-4 text-terracotta" />
                <span>Floor Occupancy Matrix</span>
              </h2>
              <p className="text-xs text-slate-muted mt-1">Bed availability by floor level</p>

              <div className="mt-4 space-y-3">
                {floorMatrix.map((f) => (
                  <div
                    key={f.floor}
                    className="p-3 bg-sand-canvas rounded-lg border border-warm-border"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-navy text-sm">{f.floor}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-surface font-medium text-slate-navy border border-warm-border">
                        {f.occupied}/{f.total} Filled
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-muted">
                      <span>{f.type}</span>
                      <span
                        className={
                          f.available > 0 ? 'text-mint-leaf font-semibold' : 'text-slate-muted'
                        }
                      >
                        {f.available > 0 ? `${f.available} Vacant` : 'Fully Booked'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t border-warm-border">
                <Link
                  href="/manage/inventory"
                  className="text-xs text-terracotta hover:underline font-semibold flex items-center justify-between"
                >
                  <span>Manage All Rooms & Beds</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Quick Export Reports Bar */}
            <div className="bg-surface rounded-xl border border-warm-border shadow-sm p-6">
              <h2 className="text-base font-heading font-bold text-slate-navy flex items-center gap-2">
                <Download className="w-4 h-4 text-action-blue" />
                <span>Export Operational Reports</span>
              </h2>
              <p className="text-xs text-slate-muted mt-1">
                Instant downloads in CSV and printable PDF
              </p>

              <div className="mt-4 space-y-2.5">
                <button
                  onClick={() => handleDownloadReport('Rent Roll & Dues Ledger', 'CSV')}
                  className="w-full text-left px-3 py-2 bg-sand-canvas hover:bg-warm-border rounded-lg text-xs font-medium text-slate-navy flex items-center justify-between transition-colors border border-warm-border"
                >
                  <span>Rent Roll & Dues (CSV)</span>
                  <Download className="w-3.5 h-3.5 text-slate-muted" />
                </button>
                <button
                  onClick={() => handleDownloadReport('Bed Occupancy Report', 'PDF')}
                  className="w-full text-left px-3 py-2 bg-sand-canvas hover:bg-warm-border rounded-lg text-xs font-medium text-slate-navy flex items-center justify-between transition-colors border border-warm-border"
                >
                  <span>Bed Occupancy (PDF)</span>
                  <Download className="w-3.5 h-3.5 text-slate-muted" />
                </button>
                <button
                  onClick={() => handleDownloadReport('Gate Curfew Audit Log', 'CSV')}
                  className="w-full text-left px-3 py-2 bg-sand-canvas hover:bg-warm-border rounded-lg text-xs font-medium text-slate-navy flex items-center justify-between transition-colors border border-warm-border"
                >
                  <span>Gate Attendance Log (CSV)</span>
                  <Download className="w-3.5 h-3.5 text-slate-muted" />
                </button>
                <button
                  onClick={() => handleDownloadReport('Maintenance SLA Report', 'CSV')}
                  className="w-full text-left px-3 py-2 bg-sand-canvas hover:bg-warm-border rounded-lg text-xs font-medium text-slate-navy flex items-center justify-between transition-colors border border-warm-border"
                >
                  <span>Complaints & SLA (CSV)</span>
                  <Download className="w-3.5 h-3.5 text-slate-muted" />
                </button>
              </div>
            </div>

            {/* Operator Shortcuts */}
            <div className="bg-surface rounded-xl border border-warm-border shadow-sm p-6">
              <h2 className="text-base font-heading font-bold text-slate-navy">
                Operator Shortcuts
              </h2>
              <div className="mt-3 space-y-2">
                <Link
                  href="/manage/leads"
                  className="block p-2.5 rounded-lg bg-sand-canvas hover:bg-warm-border border border-warm-border text-xs text-slate-navy font-medium transition-colors"
                >
                  View Prospective Seeker Leads ({kpis.newLeadsCount} New)
                </Link>
                <Link
                  href="/manage/warden"
                  className="block p-2.5 rounded-lg bg-sand-canvas hover:bg-warm-border border border-warm-border text-xs text-slate-navy font-medium transition-colors"
                >
                  Warden Security & Gate Control
                </Link>
                <Link
                  href="/stay/complaints"
                  className="block p-2.5 rounded-lg bg-sand-canvas hover:bg-warm-border border border-warm-border text-xs text-slate-navy font-medium transition-colors"
                >
                  Complaints Desk ({kpis.openComplaintsCount} Open)
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
