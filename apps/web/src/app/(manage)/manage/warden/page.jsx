// ui-spec: design-system/dormio/pages/manager-dashboard.md
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Clock,
  AlertTriangle,
  DoorOpen,
  Users,
  CheckCircle,
  XCircle,
  FileText,
  ArrowRight,
  UserCheck,
  Activity,
  Phone,
} from 'lucide-react';

export default function WardenDashboardPage() {
  const [selectedPropertyId, setSelectedPropertyId] = useState('prop-stanza-grand');
  const [activeTab, setActiveTab] = useState('sla');
  const [approvedOutpasses, setApprovedOutpasses] = useState([]);
  const [actionNotice, setActionNotice] = useState(null);

  const securityPulse = {
    totalResidents: 156,
    currentlyInside: 142,
    currentlyOutside: 14,
    lateCurfewBreaches: 2,
    curfewTime: '10:00 PM',
    curfewActive: true,
  };

  const slaTickets = [
    {
      id: 'CMP-801',
      title: 'Water supply interruption on Floor 3',
      category: 'PLUMBING',
      resident: 'Aarav Sharma (Room 304)',
      priority: 'URGENT',
      slaRemainingHours: 2,
      slaTotalHours: 12,
      status: 'IN_PROGRESS',
      technician: 'Ramesh K. (Plumber)',
    },
    {
      id: 'CMP-804',
      title: 'Geyser thermostat short circuit',
      category: 'ELECTRICAL',
      resident: 'Priya Nair (Room 210)',
      priority: 'HIGH',
      slaRemainingHours: 6,
      slaTotalHours: 24,
      status: 'ASSIGNED',
      technician: 'Suresh M. (Electrician)',
    },
    {
      id: 'CMP-809',
      title: 'Bed latch loose & study lamp replacement',
      category: 'CARPENTRY',
      resident: 'Karan Mehra (Room 102)',
      priority: 'NORMAL',
      slaRemainingHours: 38,
      slaTotalHours: 48,
      status: 'OPEN',
      technician: 'Unassigned',
    },
  ];

  const activeOutpasses = [
    {
      id: 'OUT-401',
      studentName: 'Rohan Varma',
      room: 'Room 201-B',
      destination: 'Family Wedding, Mumbai',
      departure: 'Today, 02:00 PM',
      expectedReturn: 'Sunday, 08:00 PM',
      guardianStatus: 'APPROVED',
      wardenStatus: 'PENDING_WARDEN',
      guardianContact: '+91 98220 33445',
    },
    {
      id: 'OUT-402',
      studentName: 'Ananya Deshmukh',
      room: 'Room 312-A',
      destination: 'Inter-College Hackathon, Pune',
      departure: 'Tomorrow, 08:00 AM',
      expectedReturn: 'Sunday, 06:00 PM',
      guardianStatus: 'APPROVED',
      wardenStatus: 'PENDING_WARDEN',
      guardianContact: '+91 98110 55667',
    },
  ];

  const recentGateScans = [
    {
      id: 'GT-901',
      studentName: 'Vikram Joshi',
      room: 'Room 105',
      direction: 'IN',
      timestamp: 'Today, 10:42 PM',
      verdict: 'LATE',
      minutesLate: 42,
    },
    {
      id: 'GT-902',
      studentName: 'Kunal Patil',
      room: 'Room 204',
      direction: 'IN',
      timestamp: 'Today, 10:15 PM',
      verdict: 'LATE',
      minutesLate: 15,
    },
    {
      id: 'GT-903',
      studentName: 'Aarav Sharma',
      room: 'Room 304',
      direction: 'IN',
      timestamp: 'Today, 09:30 PM',
      verdict: 'ALLOWED',
      minutesLate: 0,
    },
    {
      id: 'GT-904',
      studentName: 'Neha Sen',
      room: 'Room 118',
      direction: 'OUT',
      timestamp: 'Today, 06:15 PM',
      verdict: 'ALLOWED',
      minutesLate: 0,
    },
  ];

  const handleApproveOutpass = (id) => {
    setApprovedOutpasses((prev) => [...prev, id]);
    setActionNotice(`Outpass ${id} signed off and dispatched to Gate Scanner.`);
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
                Security & Student Care
              </span>
              <span className="text-xs text-slate-muted">Warden Console</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-heading font-bold text-slate-navy mt-1">
              Hostel Warden Operations & Resident Safety
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/guard/scan"
              className="px-3.5 py-2 bg-action-blue hover:bg-action-blue/90 text-white font-medium text-xs rounded-lg flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <DoorOpen className="w-4 h-4" />
              <span>Launch Guard Scanner PWA</span>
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
        {/* Security Pulse Status Ribbon */}
        <div className="p-4 bg-surface rounded-xl border border-warm-border shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-action-blue/10 flex items-center justify-center text-action-blue">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-navy flex items-center gap-2">
                <span>Curfew Active ({securityPulse.curfewTime} Cutoff)</span>
                <span className="px-2 py-0.5 rounded-full bg-mint-leaf/10 text-mint-leaf text-xs font-semibold">
                  Policy Enforced
                </span>
              </div>
              <p className="text-xs text-slate-muted">
                Gate scanner anti-passback and HMAC tokens live
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
            <div className="px-3 py-1.5 rounded-lg bg-sand-canvas border border-warm-border">
              <span className="text-slate-muted">Inside Hostel: </span>
              <strong className="text-mint-leaf font-bold">{securityPulse.currentlyInside}</strong>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-sand-canvas border border-warm-border">
              <span className="text-slate-muted">On Leave / Out: </span>
              <strong className="text-action-blue font-bold">
                {securityPulse.currentlyOutside}
              </strong>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive">
              <span>Late Curfew Breaches: </span>
              <strong>{securityPulse.lateCurfewBreaches}</strong>
            </div>
          </div>
        </div>

        {/* 3-Stream Operational Grid */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Stream 1: Complaints SLA Queue (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-surface rounded-xl border border-warm-border shadow-sm p-5">
              <div className="flex items-center justify-between pb-3 border-b border-warm-border">
                <h2 className="text-base font-heading font-bold text-slate-navy flex items-center gap-2">
                  <Clock className="w-4 h-4 text-terracotta" />
                  <span>SLA Countdown Queue</span>
                </h2>
                <span className="text-xs px-2 py-0.5 rounded-full bg-sand-canvas text-slate-navy font-semibold border border-warm-border">
                  {slaTickets.length} Active
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {slaTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="p-3.5 bg-sand-canvas rounded-lg border border-warm-border space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-slate-muted">
                        {ticket.id}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded font-bold ${
                          ticket.priority === 'URGENT'
                            ? 'bg-destructive/10 text-destructive border border-destructive/20'
                            : 'bg-food-amber/10 text-food-amber border border-food-amber/20'
                        }`}
                      >
                        {ticket.priority}
                      </span>
                    </div>

                    <div className="text-xs font-semibold text-slate-navy">{ticket.title}</div>

                    <div className="text-xs text-slate-muted">{ticket.resident}</div>

                    {/* SLA Progress Bar */}
                    <div className="pt-1">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-destructive font-semibold">
                          {ticket.slaRemainingHours}h remaining
                        </span>
                        <span className="text-slate-muted">{ticket.slaTotalHours}h SLA</span>
                      </div>
                      <div className="w-full bg-surface rounded-full h-1.5 overflow-hidden border border-warm-border">
                        <div
                          className={`h-1.5 rounded-full ${
                            ticket.slaRemainingHours <= 4 ? 'bg-destructive' : 'bg-food-amber'
                          }`}
                          style={{
                            width: `${Math.min(100, Math.round((ticket.slaRemainingHours / ticket.slaTotalHours) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-warm-border flex items-center justify-between text-xs">
                      <span className="text-slate-muted">Tech: {ticket.technician}</span>
                      <Link
                        href="/manage/maintenance"
                        className="text-action-blue hover:underline font-medium"
                      >
                        Inspect &rarr;
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Stream 2: Outpass & Leave Registry (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-surface rounded-xl border border-warm-border shadow-sm p-5">
              <div className="flex items-center justify-between pb-3 border-b border-warm-border">
                <h2 className="text-base font-heading font-bold text-slate-navy flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-action-blue" />
                  <span>Outpass & Leave Registry</span>
                </h2>
                <span className="text-xs px-2 py-0.5 rounded-full bg-sand-canvas text-slate-navy font-semibold border border-warm-border">
                  {activeOutpasses.length - approvedOutpasses.length} Pending
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {activeOutpasses.map((pass) => {
                  const isApproved = approvedOutpasses.includes(pass.id);
                  return (
                    <div
                      key={pass.id}
                      className="p-3.5 bg-sand-canvas rounded-lg border border-warm-border space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-navy text-xs">
                          {pass.studentName}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded bg-surface border border-warm-border text-slate-muted">
                          {pass.room}
                        </span>
                      </div>

                      <div className="text-xs text-slate-navy">
                        <span className="text-slate-muted">Destination: </span>
                        <strong>{pass.destination}</strong>
                      </div>

                      <div className="text-xs text-slate-muted space-y-0.5">
                        <div>Departure: {pass.departure}</div>
                        <div>Return: {pass.expectedReturn}</div>
                      </div>

                      <div className="pt-2 border-t border-warm-border flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1 text-mint-leaf font-semibold">
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Guardian Consent OK</span>
                        </div>
                        <a
                          href={`tel:${pass.guardianContact}`}
                          className="text-slate-muted hover:text-slate-navy flex items-center gap-1"
                          title="Call Parent"
                        >
                          <Phone className="w-3 h-3" />
                        </a>
                      </div>

                      <div className="pt-1">
                        {isApproved ? (
                          <div className="w-full py-1.5 text-center text-xs font-semibold text-mint-leaf bg-mint-leaf/10 rounded border border-mint-leaf/20">
                            Warden Sign-Off Complete
                          </div>
                        ) : (
                          <button
                            onClick={() => handleApproveOutpass(pass.id)}
                            className="w-full py-1.5 px-3 bg-action-blue hover:bg-action-blue/90 text-white font-medium text-xs rounded transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>1-Click Sign-Off Outpass</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Stream 3: Real-Time Gate Scan Activity (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-surface rounded-xl border border-warm-border shadow-sm p-5">
              <div className="flex items-center justify-between pb-3 border-b border-warm-border">
                <h2 className="text-base font-heading font-bold text-slate-navy flex items-center gap-2">
                  <Activity className="w-4 h-4 text-mint-leaf" />
                  <span>Real-Time Gate Scans</span>
                </h2>
                <span className="text-xs text-mint-leaf flex items-center gap-1 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-mint-leaf animate-pulse" />
                  Live Feed
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {recentGateScans.map((scan) => (
                  <div
                    key={scan.id}
                    className="p-3 bg-sand-canvas rounded-lg border border-warm-border flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-navy text-xs">
                          {scan.studentName}
                        </span>
                        <span className="text-xs text-slate-muted">({scan.room})</span>
                      </div>
                      <div className="mt-0.5 text-xs text-slate-muted">
                        <span>{scan.timestamp}</span>
                        {scan.minutesLate > 0 && (
                          <span className="ml-2 text-destructive font-semibold">
                            +{scan.minutesLate}m late
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs px-2 py-0.5 rounded font-bold ${
                          scan.direction === 'IN'
                            ? 'bg-mint-leaf/10 text-mint-leaf'
                            : 'bg-action-blue/10 text-action-blue'
                        }`}
                      >
                        {scan.direction}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded font-bold ${
                          scan.verdict === 'LATE'
                            ? 'bg-destructive/10 text-destructive border border-destructive/20'
                            : 'bg-mint-leaf/10 text-mint-leaf'
                        }`}
                      >
                        {scan.verdict}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t border-warm-border">
                <Link
                  href="/guard/scan"
                  className="text-xs text-action-blue hover:underline font-semibold flex items-center justify-between"
                >
                  <span>Open Full Gate Log History</span>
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
