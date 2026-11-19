// ui-spec: design-system/dormio/pages/maintenance.md
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import {
  Wrench,
  CheckCircle,
  Clock,
  Warning,
  Camera,
  User,
  MapPin,
  ArrowRight,
  X,
  Phone,
  ShieldCheck,
} from '@phosphor-icons/react';

export default function MaintenanceManagePage() {
  const [selectedFilter, setSelectedFilter] = useState('ALL');
  const [showProofModal, setShowProofModal] = useState(false);
  const [activeJob, setActiveJob] = useState(null);
  const [resolutionNotes, setResolutionNotes] = useState('');

  const [jobs, setJobs] = useState([
    {
      id: 'job-101',
      ticketNumber: 'CMP-202610-104',
      room: 'Room B-204 (Floor 2)',
      resident: 'Aarav Patel',
      residentPhone: '+91 98221 00112',
      category: 'ELECTRICAL',
      title: 'Geyser not heating in bathroom',
      description:
        'The bathroom geyser power indicator turns on but water remains cold after 20 minutes.',
      priority: 'HIGH',
      status: 'ASSIGNED',
      slaHoursLeft: 14,
    },
    {
      id: 'job-102',
      ticketNumber: 'CMP-202610-098',
      room: 'Room B-108 (Floor 1)',
      resident: 'Rohan Mehra',
      residentPhone: '+91 98221 33445',
      category: 'PLUMBING',
      title: 'Washbasin drainage slow / clogged',
      description: 'Water takes several minutes to drain out completely.',
      priority: 'MEDIUM',
      status: 'IN_PROGRESS',
      slaHoursLeft: 28,
    },
    {
      id: 'job-103',
      ticketNumber: 'CMP-202610-062',
      room: 'Room A-301 (Floor 3)',
      resident: 'Pooja Hegde',
      residentPhone: '+91 98221 77889',
      category: 'CARPENTRY',
      title: 'Wardrobe door hinge loose',
      description: 'Right door of main almirah is hanging off top hinge.',
      priority: 'LOW',
      status: 'RESOLVED',
      slaHoursLeft: 0,
    },
  ]);

  const updateJobStatus = (id, newStatus) => {
    setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, status: newStatus } : j)));
  };

  const handleOpenProof = (job) => {
    setActiveJob(job);
    setShowProofModal(true);
  };

  const handleConfirmResolution = (e) => {
    e.preventDefault();
    if (!activeJob) return;
    updateJobStatus(activeJob.id, 'RESOLVED');
    setShowProofModal(false);
    setResolutionNotes('');
  };

  const filteredJobs = jobs.filter((j) => {
    if (selectedFilter === 'ALL') return true;
    if (selectedFilter === 'ASSIGNED') return j.status === 'ASSIGNED';
    if (selectedFilter === 'IN_PROGRESS') return j.status === 'IN_PROGRESS';
    if (selectedFilter === 'RESOLVED') return j.status === 'RESOLVED';
    return true;
  });

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold font-heading text-foreground">
                Maintenance Job Queue
              </h1>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-primary/10 text-primary border border-primary/20">
                Technician Station
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Assigned repair tickets, live SLAs, and resolution proof uploads
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600">
            <ShieldCheck className="w-4 h-4" />
            <span>Campus Service Operations</span>
          </div>
        </div>

        {/* Filter Buttons */}
        <div className="flex flex-wrap gap-2">
          {['ALL', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED'].map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setSelectedFilter(filter)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all shadow-sm ${
                selectedFilter === filter
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card border border-border text-muted-foreground hover:text-foreground'
              }`}
            >
              {filter.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Jobs Stream */}
        <div className="space-y-4">
          {filteredJobs.map((job) => (
            <div
              key={job.id}
              className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-primary">
                      {job.ticketNumber}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground">
                      {job.category}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        job.priority === 'HIGH'
                          ? 'bg-destructive/10 text-destructive border border-destructive/20'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {job.priority} Priority
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-foreground font-heading">{job.title}</h3>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  {job.status !== 'RESOLVED' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-mono font-medium bg-amber-500/10 text-amber-800 border border-amber-500/20">
                      <Clock className="w-3.5 h-3.5 text-amber-700" />
                      {job.slaHoursLeft}h SLA
                    </span>
                  )}
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      job.status === 'RESOLVED'
                        ? 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20'
                        : 'bg-primary/10 text-primary border border-primary/20'
                    }`}
                  >
                    {job.status.replace('_', ' ')}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-primary" />
                  <span className="font-semibold text-foreground">{job.room}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <User className="w-4 h-4 text-muted-foreground" />
                  <span>
                    Resident: <strong className="text-foreground">{job.resident}</strong>
                  </span>
                </div>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">{job.description}</p>

              {/* Technician Action Buttons */}
              <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs">
                <a
                  href={`tel:${job.residentPhone}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-muted/50 hover:bg-muted text-foreground transition-colors font-medium"
                >
                  <Phone className="w-3.5 h-3.5 text-primary" />
                  Call Resident ({job.residentPhone})
                </a>

                <div className="flex items-center gap-2">
                  {job.status === 'ASSIGNED' && (
                    <button
                      type="button"
                      onClick={() => updateJobStatus(job.id, 'IN_PROGRESS')}
                      className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity shadow-sm"
                    >
                      Start Work (In Progress)
                    </button>
                  )}

                  {job.status === 'IN_PROGRESS' && (
                    <button
                      type="button"
                      onClick={() => handleOpenProof(job)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold hover:opacity-90 transition-opacity shadow-sm"
                    >
                      <Camera className="w-4 h-4" />
                      Mark Resolved + Upload Proof
                    </button>
                  )}

                  {job.status === 'RESOLVED' && (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <CheckCircle className="w-4 h-4" />
                      Completed & Proof Archived
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Completion Proof Modal */}
      {showProofModal && activeJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
          <div className="bg-card border border-border rounded-2xl max-w-md w-full p-6 space-y-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold text-foreground">Attach Resolution Proof</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowProofModal(false)}
                className="text-muted-foreground hover:text-foreground p-1"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmResolution} className="space-y-4 text-xs">
              <div>
                <span className="text-muted-foreground">Job Ticket:</span>
                <div className="font-bold text-foreground">{activeJob.title}</div>
                <div className="text-muted-foreground">{activeJob.room}</div>
              </div>

              <div className="p-4 rounded-xl border border-dashed border-border flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-foreground cursor-pointer bg-muted/20">
                <Camera className="w-6 h-6 text-primary" />
                <span className="font-semibold">Take / Upload Repair Photo</span>
                <span className="text-muted-foreground text-xs">Proof of completed work</span>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Technician Notes</label>
                <textarea
                  rows={2}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="e.g. Replaced heating element and verified thermostat"
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProofModal(false)}
                  className="py-2 px-4 border border-border rounded-xl font-semibold text-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-5 bg-emerald-600 text-white font-semibold rounded-xl hover:opacity-90 transition-opacity shadow-sm"
                >
                  Verify & Mark Resolved
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
