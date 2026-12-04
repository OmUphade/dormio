// ui-spec: design-system/dormio/pages/notices.md
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { saveCachedStayResource, getCachedStayResource } from '@/lib/offline-store';
import {
  Megaphone,
  PushPin,
  WarningCircle,
  Warning,
  CheckCircle,
  Clock,
  ShieldWarning,
  DownloadSimple,
  ArrowLeft,
  X,
  FileText,
  User,
  CaretRight,
} from '@phosphor-icons/react';

export default function NoticesPage() {
  const [selectedAudience, setSelectedAudience] = useState('ALL');
  const [acknowledgedIds, setAcknowledgedIds] = useState(new Set(['notif-diwali']));
  const [emergencyAcknowledged, setEmergencyAcknowledged] = useState(false);
  const [selectedNotice, setSelectedNotice] = useState(null);
  const [cachedOffline, setCachedOffline] = useState(false);

  // Demo notices data conforming to P-04h spec
  const emergencyAlert = {
    id: 'emg-water-01',
    title: 'Emergency Water Supply Maintenance',
    message:
      'Main municipal water supply pipeline undergoing repair. Storage water available. Regular supply resumes at 5:30 PM.',
    severity: 'CRITICAL',
    time: '35 mins ago',
    active: true,
  };

  const noticesList = [
    {
      id: 'notif-curfew',
      title: 'Updated Gate Curfew & Diwali Vacation Guidelines',
      content:
        'All residents planning to travel for Diwali break must submit an Outpass request at least 24 hours in advance with guardian confirmation. Night curfew will strictly remain 10:00 PM for residents staying on campus.',
      category: 'RULES',
      audienceType: 'ALL',
      isPinned: true,
      author: 'Warden Office (Col. Sharma)',
      createdAt: '18 Oct 2026',
      acknowledgmentRequired: true,
      attachments: ['Diwali_Leave_Circular_2026.pdf'],
    },
    {
      id: 'notif-wifi',
      title: 'High-Speed Wi-Fi Router Upgrades on Block B',
      content:
        'New dual-band Wi-Fi 6 access points are being configured across Floors 1 and 2 today between 2:00 PM and 4:00 PM. Brief intermittent disconnects may occur for 5-10 minutes.',
      category: 'MAINTENANCE',
      audienceType: 'BLOCK',
      targetAudienceId: 'Block B',
      isPinned: true,
      author: 'Campus IT Dept',
      createdAt: '19 Oct 2026',
      acknowledgmentRequired: false,
      attachments: [],
    },
    {
      id: 'notif-mess',
      title: 'Special Sunday Feast Menu Vote',
      content:
        'Vote for this Sunday special lunch menu by Friday 8:00 PM via My Stay dining tab. Options: Paneer Butter Masala vs Dal Makhani combo.',
      category: 'DINING',
      audienceType: 'RESIDENTS',
      isPinned: false,
      author: 'Mess Committee',
      createdAt: '20 Oct 2026',
      acknowledgmentRequired: false,
      attachments: [],
    },
    {
      id: 'notif-diwali',
      title: 'Hostel Annual Pest Control Drive',
      content:
        'Routine eco-friendly pest control drive scheduled for common corridors, mess dining hall, and stairwells this Saturday morning 10:00 AM – 1:00 PM.',
      category: 'GENERAL',
      audienceType: 'ALL',
      isPinned: false,
      author: 'Facility Management',
      createdAt: '15 Oct 2026',
      acknowledgmentRequired: true,
      attachments: ['Safety_Data_Sheet.pdf'],
    },
  ];

  useEffect(() => {
    const syncNoticesCache = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setCachedOffline(true);
        await getCachedStayResource('NOTICES_LIST');
      } else {
        setCachedOffline(false);
        await saveCachedStayResource('NOTICES_LIST', noticesList);
      }
    };
    syncNoticesCache();
    window.addEventListener('online', syncNoticesCache);
    window.addEventListener('offline', syncNoticesCache);
    return () => {
      window.removeEventListener('online', syncNoticesCache);
      window.removeEventListener('offline', syncNoticesCache);
    };
  }, []);

  const handleAcknowledge = (id) => {
    setAcknowledgedIds((prev) => new Set([...prev, id]));
  };

  const filteredNotices = noticesList.filter((n) => {
    if (selectedAudience === 'ALL') return true;
    if (selectedAudience === 'BLOCK_B')
      return n.audienceType === 'BLOCK' || n.audienceType === 'ALL';
    if (selectedAudience === 'DINING') return n.category === 'DINING';
    if (selectedAudience === 'RULES') return n.category === 'RULES';
    return true;
  });

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {cachedOffline && (
          <div className="p-3 rounded-lg bg-warning/10 border border-warning text-xs font-semibold text-foreground">
            Offline Mode: Displaying last cached hostel notices and circulars from local storage.
          </div>
        )}
        {/* Breadcrumb Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <Link
              href="/stay"
              className="p-2 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Back to My Stay"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold font-heading text-foreground">Notice Board</h1>
                <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-primary/10 text-primary border border-primary/20">
                  Greenwood Campus
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Official notices, circulars, and real-time property announcements
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Live Notice Stream</span>
          </div>
        </div>

        {/* Emergency Alert Banner (Task 9.4) */}
        {emergencyAlert.active && !emergencyAcknowledged && (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-5 space-y-3 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-destructive text-destructive-foreground mt-0.5">
                  <ShieldWarning className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-destructive">
                      Critical Broadcast
                    </span>
                    <span className="text-xs text-muted-foreground">· {emergencyAlert.time}</span>
                  </div>
                  <h2 className="text-base font-bold text-foreground font-heading">
                    {emergencyAlert.title}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1 max-w-3xl leading-relaxed">
                    {emergencyAlert.message}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEmergencyAcknowledged(true)}
                className="self-start sm:self-center px-4 py-2 rounded-xl bg-destructive text-destructive-foreground font-semibold text-xs hover:opacity-90 transition-opacity whitespace-nowrap shadow-sm"
              >
                Acknowledge Alert
              </button>
            </div>
          </div>
        )}

        {/* Filter Audience Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'ALL', label: 'All Notices' },
            { id: 'BLOCK_B', label: 'Block B Only' },
            { id: 'DINING', label: 'Dining & Mess' },
            { id: 'RULES', label: 'Rules & Curfew' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedAudience(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all shadow-sm ${
                selectedAudience === tab.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card border border-border text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 2-Column Responsive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Notice Feed (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            {filteredNotices.map((notice) => {
              const isAcknowledged = acknowledgedIds.has(notice.id);
              return (
                <div
                  key={notice.id}
                  className={`p-6 rounded-2xl bg-card border transition-shadow shadow-sm space-y-4 ${
                    notice.isPinned ? 'border-primary/40 ring-1 ring-primary/20' : 'border-border'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {notice.isPinned && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
                            <PushPin className="w-3.5 h-3.5" />
                            Pinned Notice
                          </span>
                        )}
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground">
                          {notice.category}
                        </span>
                        {notice.targetAudienceId && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
                            Target: {notice.targetAudienceId}
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-foreground font-heading">
                        {notice.title}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{notice.author}</span>
                        <span>·</span>
                        <span>{notice.createdAt}</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">{notice.content}</p>

                  {/* Attachments */}
                  {notice.attachments.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
                      {notice.attachments.map((file, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => alert(`Downloading ${file}`)}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border bg-muted/50 hover:bg-muted text-xs font-medium text-foreground transition-colors"
                        >
                          <FileText className="w-4 h-4 text-primary" />
                          <span>{file}</span>
                          <DownloadSimple className="w-3.5 h-3.5 text-muted-foreground" />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Acknowledgment Bar */}
                  {notice.acknowledgmentRequired && (
                    <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
                      <div className="text-muted-foreground">
                        Official circular requiring resident confirmation.
                      </div>
                      {isAcknowledged ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-semibold text-emerald-700 bg-emerald-500/10 border border-emerald-500/20">
                          <CheckCircle className="w-4 h-4" />
                          Acknowledged
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleAcknowledge(notice.id)}
                          className="px-3.5 py-1.5 rounded-xl bg-primary text-primary-foreground font-semibold text-xs hover:opacity-90 transition-opacity shadow-sm"
                        >
                          Acknowledge & Mark Read
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right Sidebar (4 cols) */}
          <div className="lg:col-span-4 space-y-6">
            {/* Compliance Progress Card */}
            <div className="p-6 rounded-2xl bg-card border border-border space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="text-sm font-bold text-foreground font-heading">
                  Circular Compliance
                </h3>
                <span className="text-xs font-semibold text-emerald-600">Up to date</span>
              </div>
              <div className="space-y-2 text-xs text-muted-foreground">
                <div className="flex justify-between">
                  <span>Acknowledged Circulars:</span>
                  <span className="font-bold text-foreground">
                    {acknowledgedIds.size} / 2 required
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all"
                    style={{ width: `${(acknowledgedIds.size / 2) * 100}%` }}
                  />
                </div>
                <p className="text-xs leading-relaxed pt-1">
                  Staying updated ensures you never miss gate lockins, maintenance windows, or
                  warden alerts.
                </p>
              </div>
            </div>

            {/* Emergency Contacts Card */}
            <div className="p-6 rounded-2xl bg-card border border-border space-y-4 shadow-sm">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <ShieldWarning className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-bold text-foreground font-heading">
                  Property Helplines
                </h3>
              </div>
              <div className="space-y-3 text-xs">
                <div>
                  <div className="font-semibold text-foreground">Head Warden Desk</div>
                  <div className="text-muted-foreground font-mono">+91 98230 11223 (24x7)</div>
                </div>
                <div>
                  <div className="font-semibold text-foreground">Main Security Gate</div>
                  <div className="text-muted-foreground font-mono">+91 98230 44556</div>
                </div>
                <div>
                  <div className="font-semibold text-foreground">Medical / First Aid Room</div>
                  <div className="text-muted-foreground font-mono">
                    Block A, Ground Floor (Ext 104)
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
