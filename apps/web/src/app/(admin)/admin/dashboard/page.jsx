// ui-spec: design-system/dormio/pages/admin-dashboard.md
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  Building,
  ShieldCheck,
  ShieldAlert,
  Users,
  CheckCircle,
  FileText,
  MapPin,
  ArrowRight,
  Filter,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const [activeCityFilter, setActiveCityFilter] = useState('ALL');
  const [resolvedReports, setResolvedReports] = useState([]);
  const [actionNotice, setActionNotice] = useState(null);

  const platformLiquidity = {
    totalProperties: 148,
    verifiedProperties: 142,
    totalPlatformBeds: 2450,
    thirtyDayGmvPaise: 428000000, // ₹42.8 Lakh
    seekerLeadsLast30Days: 1280,
  };

  const verificationFunnel = {
    pendingKycCount: 4,
    pendingListingCount: 6,
    staleListingsCount: 2,
  };

  const moderationReports = [
    {
      id: 'REP-101',
      targetType: 'REVIEW',
      targetTitle: 'Suspicious fake review on Stanza Hinjawadi',
      reason: 'SPAM',
      details: 'Repeated promotional text with external telegram link.',
      reportedAt: 'Today, 11:30 AM',
      reporter: 'Resident Vivek K.',
    },
    {
      id: 'REP-102',
      targetType: 'LISTING',
      targetTitle: 'Apex PG Kothrud - Inaccurate room pictures',
      reason: 'INACCURATE',
      details: 'Photos show AC and attached bath, but actual room is non-AC.',
      reportedAt: 'Yesterday, 04:15 PM',
      reporter: 'Seeker Sneha D.',
    },
  ];

  const regionalMarketplace = [
    {
      city: 'Pune',
      activeProperties: 82,
      totalListings: 114,
      avgRentPaise: 850000,
      conversionRate: 74,
    },
    {
      city: 'Bengaluru',
      activeProperties: 44,
      totalListings: 68,
      avgRentPaise: 1150000,
      conversionRate: 81,
    },
    {
      city: 'Kota',
      activeProperties: 22,
      totalListings: 35,
      avgRentPaise: 650000,
      conversionRate: 68,
    },
  ];

  const handleResolveReport = (id, action) => {
    setResolvedReports((prev) => [...prev, id]);
    setActionNotice(`Report ${id} resolved with action: ${action}`);
    setTimeout(() => setActionNotice(null), 3000);
  };

  return (
    <div className="min-h-screen bg-sand-canvas text-slate-navy pb-16">
      {/* Header Bar */}
      <div className="bg-surface border-b border-warm-border sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-action-blue/10 text-action-blue border border-action-blue/20">
                Central Platform Operations
              </span>
              <span className="text-xs text-slate-muted">Admin Console</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-heading font-bold text-slate-navy mt-1">
              Platform Liquidity & Trust Safety
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/admin/verification"
              className="px-3.5 py-2 bg-action-blue hover:bg-action-blue/90 text-white font-medium text-xs rounded-lg flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                KYC & Listing Queue (
                {verificationFunnel.pendingKycCount + verificationFunnel.pendingListingCount})
              </span>
            </Link>
          </div>
        </div>
      </div>

      {actionNotice && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
          <div className="p-3 bg-mint-leaf/10 border border-mint-leaf/20 rounded-lg text-sm text-mint-leaf font-medium flex items-center justify-between">
            <span>{actionNotice}</span>
            <CheckCircle className="w-4 h-4" />
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {/* Macro KPI Banner */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 bg-surface rounded-xl border border-warm-border shadow-sm">
            <div className="text-xs font-semibold text-slate-muted uppercase tracking-wider">
              Verified Listings
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-heading font-bold text-slate-navy">
              {platformLiquidity.totalProperties}
            </div>
            <div className="mt-2 text-xs text-mint-leaf font-semibold flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>96% verified with KYC</span>
            </div>
          </div>

          <div className="p-5 bg-surface rounded-xl border border-warm-border shadow-sm">
            <div className="text-xs font-semibold text-slate-muted uppercase tracking-wider">
              Network Capacity
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-heading font-bold text-slate-navy">
              {platformLiquidity.totalPlatformBeds.toLocaleString('en-IN')}
            </div>
            <div className="mt-2 text-xs text-slate-muted">Live beds across 3 clusters</div>
          </div>

          <div className="p-5 bg-surface rounded-xl border border-warm-border shadow-sm">
            <div className="text-xs font-semibold text-slate-muted uppercase tracking-wider">
              30-Day GMV
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-heading font-bold text-slate-navy">
              ₹{(platformLiquidity.thirtyDayGmvPaise / 10000000).toFixed(1)}L
            </div>
            <div className="mt-2 text-xs text-mint-leaf font-medium">Direct UPI rent volume</div>
          </div>

          <div className="p-5 bg-surface rounded-xl border border-warm-border shadow-sm">
            <div className="text-xs font-semibold text-slate-muted uppercase tracking-wider">
              Seeker Inquiries
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-heading font-bold text-action-blue">
              {platformLiquidity.seekerLeadsLast30Days.toLocaleString('en-IN')}
            </div>
            <div className="mt-2 text-xs text-slate-muted">Leads connected to property owners</div>
          </div>
        </div>

        {/* 2-Column Operational Grid */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Moderation & Trust Triage Desk (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-surface rounded-xl border border-warm-border shadow-sm p-6">
              <div className="flex items-center justify-between pb-4 border-b border-warm-border">
                <h2 className="text-lg font-heading font-bold text-slate-navy flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-destructive" />
                  <span>Trust & Safety Moderation Desk</span>
                </h2>
                <span className="text-xs font-semibold text-destructive bg-destructive/10 px-2.5 py-1 rounded-full border border-destructive/20">
                  {moderationReports.length - resolvedReports.length} Open Reports
                </span>
              </div>

              <div className="mt-6 space-y-4">
                {moderationReports.map((report) => {
                  const isResolved = resolvedReports.includes(report.id);
                  return (
                    <div
                      key={report.id}
                      className="p-4 bg-sand-canvas rounded-lg border border-warm-border space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs px-2 py-0.5 rounded bg-surface border border-warm-border font-bold text-slate-navy">
                            {report.targetType}
                          </span>
                          <span className="text-xs px-2 py-0.5 rounded font-bold bg-destructive/10 text-destructive border border-destructive/20">
                            {report.reason}
                          </span>
                        </div>
                        <span className="text-xs text-slate-muted">{report.reportedAt}</span>
                      </div>

                      <div className="text-xs font-bold text-slate-navy">{report.targetTitle}</div>

                      <p className="text-xs text-slate-muted">&quot;{report.details}&quot;</p>

                      <div className="pt-2 border-t border-warm-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
                        <span className="text-slate-muted">Reported by: {report.reporter}</span>
                        {isResolved ? (
                          <span className="text-mint-leaf font-bold flex items-center gap-1">
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>Action Taken</span>
                          </span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleResolveReport(report.id, 'HIDE_CONTENT')}
                              className="px-3 py-1 bg-sand-canvas hover:bg-warm-border text-slate-navy font-semibold rounded border border-warm-border transition-colors"
                            >
                              Hide Content
                            </button>
                            <button
                              onClick={() => handleResolveReport(report.id, 'SUSPEND_LISTING')}
                              className="px-3 py-1 bg-destructive hover:bg-destructive/90 text-white font-semibold rounded transition-colors"
                            >
                              Suspend
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Regional Marketplace Liquidity Matrix (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-surface rounded-xl border border-warm-border shadow-sm p-6">
              <h2 className="text-lg font-heading font-bold text-slate-navy flex items-center gap-2">
                <MapPin className="w-5 h-5 text-terracotta" />
                <span>Regional Marketplace Liquidity</span>
              </h2>
              <p className="text-xs text-slate-muted mt-1">
                Multi-city supply, average rent, and conversion
              </p>

              <div className="mt-6 space-y-4">
                {regionalMarketplace.map((reg) => (
                  <div
                    key={reg.city}
                    className="p-3.5 bg-sand-canvas rounded-lg border border-warm-border"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-navy text-sm">{reg.city}</span>
                      <span className="text-xs font-semibold text-mint-leaf bg-surface px-2 py-0.5 rounded border border-warm-border">
                        {reg.conversionRate}% Booking Conv.
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-xs text-slate-muted">
                      <span>
                        {reg.activeProperties} Hostels / PGs ({reg.totalListings} listings)
                      </span>
                      <strong className="text-slate-navy">
                        Avg ₹{(reg.avgRentPaise / 100).toLocaleString('en-IN')}/mo
                      </strong>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-4 border-t border-warm-border">
                <Link
                  href="/admin/verification"
                  className="text-xs text-action-blue hover:underline font-semibold flex items-center justify-between"
                >
                  <span>Open Verification Queue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
