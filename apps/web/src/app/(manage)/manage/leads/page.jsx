// ui-spec: design-system/dormio/pages/leads.md
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import {
  Users,
  ChatCircleDots,
  PhoneCall,
  CalendarCheck,
  Funnel,
  CheckCircle,
  XCircle,
  Clock,
  ArrowRight,
  HouseSimple,
  ChatTeardropText,
} from '@phosphor-icons/react';

const INITIAL_LEADS = [
  {
    id: 'lead-1',
    seekerName: 'Aditya Deshmukh',
    seekerPhone: '+91 98234 56789',
    seekerEmail: 'aditya.deshmukh@gmail.com',
    propertyName: 'Stanza Living Hinjawadi Grand',
    roomInterest: 'Double Sharing AC',
    budget: '₹8,500/mo',
    moveInDate: '2026-11-01',
    status: 'NEW',
    notes: 'Interning at Infosys Phase 1. Needs Wi-Fi speed check.',
    createdAt: '15 mins ago',
    type: 'ENQUIRY',
  },
  {
    id: 'lead-2',
    seekerName: 'Rohan Mehra',
    seekerPhone: '+91 98765 43210',
    seekerEmail: 'rohan.m@outlook.com',
    propertyName: 'Stanza Living Hinjawadi Grand',
    roomInterest: 'Single Room Private',
    budget: '₹12,000/mo',
    moveInDate: '2026-11-05',
    status: 'CONTACTED',
    notes: 'Spoke over phone. Shared photos of corner room.',
    createdAt: '3 hours ago',
    type: 'ENQUIRY',
  },
  {
    id: 'lead-3',
    seekerName: 'Saurabh Kulkarni',
    seekerPhone: '+91 99887 76655',
    seekerEmail: 'saurabh.k@yahoo.com',
    propertyName: 'Sai Balaji Boys PG',
    roomInterest: 'Triple Sharing',
    budget: '₹5,500/mo',
    moveInDate: '2026-10-25',
    status: 'VISITED',
    notes: 'Visited on Saturday afternoon. Liked mess food quality.',
    createdAt: 'Yesterday',
    type: 'VISIT_REQUEST',
    visitSlot: '2026-10-24 16:00',
  },
  {
    id: 'lead-4',
    seekerName: 'Priya Nair',
    seekerPhone: '+91 91234 56780',
    seekerEmail: 'priya.nair@gmail.com',
    propertyName: 'Annapurna Executive Mess',
    roomInterest: 'Monthly Mess Subscription',
    budget: '₹3,200/mo',
    moveInDate: '2026-10-22',
    status: 'CONVERTED',
    notes: 'Subscription fee paid via direct UPI.',
    createdAt: '2 days ago',
    type: 'ENQUIRY',
  },
];

const STATUS_OPTIONS = ['ALL', 'NEW', 'CONTACTED', 'VISITED', 'CONVERTED', 'LOST'];

export default function OwnerLeadInboxPage() {
  const [leads, setLeads] = useState(INITIAL_LEADS);
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [activeTab, setActiveTab] = useState('ALL'); // 'ALL' | 'VISITS'
  const [feedback, setFeedback] = useState('');

  const handleStatusChange = (id, newStatus) => {
    setLeads((prev) =>
      prev.map((lead) => (lead.id === id ? { ...lead, status: newStatus } : lead))
    );
    setFeedback(`Lead status updated to ${newStatus}`);
    setTimeout(() => setFeedback(''), 3000);
  };

  const filteredLeads = leads.filter((lead) => {
    if (activeTab === 'VISITS' && lead.type !== 'VISIT_REQUEST') return false;
    if (activeFilter === 'ALL') return true;
    return lead.status === activeFilter;
  });

  const newLeadsCount = leads.filter((l) => l.status === 'NEW').length;
  const visitsCount = leads.filter((l) => l.type === 'VISIT_REQUEST').length;

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Toast Feedback */}
        {feedback && (
          <div className="fixed bottom-6 right-6 z-50 bg-card border border-primary text-foreground text-xs px-4 py-3 rounded-lg shadow-lg flex items-center gap-2">
            <CheckCircle weight="fill" className="w-4 h-4 text-primary" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Breadcrumb Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-border">
          <div>
            <div className="text-xs text-muted-foreground uppercase tracking-wide font-medium mb-1">
              Operator Console · Admissions
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
              Leads & Enquiry Inbox
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Respond to seekers, manage visit requests, and convert vacancies.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/manage/inventory">
              <Button
                variant="outline"
                className="text-xs font-semibold border-border hover:border-primary"
              >
                Bed Inventory
              </Button>
            </Link>
            <Link href="/owner/properties/new">
              <Button className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold">
                + New Property
              </Button>
            </Link>
          </div>
        </div>

        {/* Top KPI Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 my-6">
          <div className="bg-card p-4 rounded-xl border border-border shadow-sm">
            <div className="text-xs text-muted-foreground mb-1">Total Enquiries</div>
            <div className="text-2xl font-bold text-foreground">{leads.length}</div>
            <div className="text-xs text-primary mt-1 font-medium">All active properties</div>
          </div>
          <div className="bg-card p-4 rounded-xl border border-primary/40 shadow-sm">
            <div className="text-xs text-muted-foreground mb-1">Action Required</div>
            <div className="text-2xl font-bold text-primary">{newLeadsCount} New</div>
            <div className="text-xs text-muted-foreground mt-1">Awaiting first response</div>
          </div>
          <div className="bg-card p-4 rounded-xl border border-border shadow-sm">
            <div className="text-xs text-muted-foreground mb-1">Scheduled Visits</div>
            <div className="text-2xl font-bold text-foreground">{visitsCount}</div>
            <div className="text-xs text-secondary mt-1 font-medium">Upcoming site tours</div>
          </div>
          <div className="bg-card p-4 rounded-xl border border-border shadow-sm">
            <div className="text-xs text-muted-foreground mb-1">Converted Stays</div>
            <div className="text-2xl font-bold text-foreground">
              {leads.filter((l) => l.status === 'CONVERTED').length}
            </div>
            <div className="text-xs text-muted-foreground mt-1">Direct admission closed</div>
          </div>
        </div>

        {/* Filter Navigation Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card p-3 rounded-xl border border-border mb-6">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {STATUS_OPTIONS.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setActiveFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeFilter === status
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'VISITS' ? 'ALL' : 'VISITS')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                activeTab === 'VISITS'
                  ? 'bg-secondary text-secondary-foreground border-secondary'
                  : 'bg-card text-foreground border-border hover:border-primary'
              }`}
            >
              <CalendarCheck weight="bold" className="w-3.5 h-3.5" />
              <span>Visits Only ({visitsCount})</span>
            </button>
          </div>
        </div>

        {/* Lead Items Stream */}
        {filteredLeads.length === 0 ? (
          <div className="text-center py-16 px-4 bg-card rounded-xl border border-border">
            <ChatCircleDots
              weight="duotone"
              className="w-12 h-12 text-muted-foreground mx-auto mb-3"
            />
            <h3 className="text-base font-bold text-foreground">No leads in this stage</h3>
            <p className="text-xs text-muted-foreground mt-1">
              Switch filter tabs to review enquiries or scheduled visits.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredLeads.map((lead) => {
              const isNew = lead.status === 'NEW';
              return (
                <div
                  key={lead.id}
                  className={`bg-card rounded-xl border p-5 transition-all shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 ${
                    isNew
                      ? 'border-primary/50 ring-1 ring-primary/20'
                      : 'border-border hover:border-primary/40'
                  }`}
                >
                  {/* Seeker information & notes */}
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-base text-foreground">{lead.seekerName}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider ${
                          lead.status === 'NEW'
                            ? 'bg-primary/10 text-primary'
                            : lead.status === 'CONVERTED'
                              ? 'bg-secondary/15 text-secondary'
                              : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {lead.status}
                      </span>
                      {lead.type === 'VISIT_REQUEST' && (
                        <span className="px-2 py-0.5 rounded text-xs font-bold bg-secondary/10 text-secondary border border-secondary/20 flex items-center gap-1">
                          <CalendarCheck className="w-3 h-3" />
                          <span>Visit Scheduled</span>
                        </span>
                      )}
                      <span className="text-xs text-muted-foreground ml-auto md:ml-0">
                        {lead.createdAt}
                      </span>
                    </div>

                    <div className="text-xs text-foreground flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="font-semibold text-primary">{lead.propertyName}</span>
                      <span className="text-muted-foreground">·</span>
                      <span>
                        Config: <strong>{lead.roomInterest}</strong>
                      </span>
                      <span className="text-muted-foreground">·</span>
                      <span>
                        Move-in: <strong>{lead.moveInDate}</strong>
                      </span>
                      {lead.visitSlot && (
                        <>
                          <span className="text-muted-foreground">·</span>
                          <span className="text-secondary font-semibold">
                            Slot: {lead.visitSlot}
                          </span>
                        </>
                      )}
                    </div>

                    {lead.notes && (
                      <p className="text-xs text-muted-foreground bg-muted/60 p-2.5 rounded-lg border border-border">
                        &quot;{lead.notes}&quot;
                      </p>
                    )}
                  </div>

                  {/* Actions Tray: WhatsApp, Call, Status Selector */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                    {/* Direct Contact buttons */}
                    <a
                      href={`https://wa.me/${lead.seekerPhone.replace(/[^0-9]/g, '')}?text=Hello%20${encodeURIComponent(
                        lead.seekerName
                      )},%20thank%20you%20for%20enquiring%20about%20${encodeURIComponent(lead.propertyName)}.`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-secondary text-secondary-foreground text-xs font-semibold shadow-sm hover:bg-secondary/90 transition-colors"
                    >
                      <ChatCircleDots weight="bold" className="w-4 h-4" />
                      <span>WhatsApp</span>
                    </a>

                    <a
                      href={`tel:${lead.seekerPhone}`}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-card hover:border-primary text-foreground text-xs font-semibold shadow-sm transition-colors"
                    >
                      <PhoneCall weight="bold" className="w-4 h-4 text-primary" />
                      <span>{lead.seekerPhone}</span>
                    </a>

                    {/* Status dropdown */}
                    <select
                      value={lead.status}
                      onChange={(e) => handleStatusChange(lead.id, e.target.value)}
                      className="text-xs font-semibold py-2 px-3 rounded-lg border border-border bg-card text-foreground focus:outline-none focus:border-primary cursor-pointer"
                    >
                      <option value="NEW">Status: New</option>
                      <option value="CONTACTED">Status: Contacted</option>
                      <option value="VISITED">Status: Visited</option>
                      <option value="CONVERTED">Status: Converted</option>
                      <option value="LOST">Status: Lost</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
