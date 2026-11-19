// ui-spec: design-system/dormio/pages/complaints.md
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import {
  Wrench,
  Clock,
  CheckCircle,
  WarningCircle,
  ChatCircleText,
  ArrowClockwise,
  Star,
  Plus,
  ArrowLeft,
  X,
  Camera,
  User,
  ShieldCheck,
  Lightning,
  Drop,
  WifiHigh,
  Broom,
} from '@phosphor-icons/react';

export default function ComplaintsPage() {
  const [showNewModal, setShowNewModal] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedTicketForRating, setSelectedTicketForRating] = useState(null);
  const [ratingStars, setRatingStars] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [activeTab, setActiveTab] = useState('ACTIVE');

  // Form states
  const [newCategory, setNewCategory] = useState('PLUMBING');
  const [newPriority, setNewPriority] = useState('MEDIUM');
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');

  const [complaintsList, setComplaintsList] = useState([
    {
      id: 'cmp-01',
      ticketNumber: 'CMP-202610-104',
      category: 'ELECTRICAL',
      title: 'Geyser not heating in Room B-204 Bathroom',
      description:
        'The bathroom geyser power indicator turns on but water remains cold after 20 minutes.',
      priority: 'HIGH',
      status: 'ASSIGNED',
      assignedTo: 'Ramesh (Electrician)',
      slaHoursRemaining: 14,
      createdAt: '19 Oct 2026, 08:30 AM',
      commentsCount: 2,
    },
    {
      id: 'cmp-02',
      ticketNumber: 'CMP-202610-098',
      category: 'INTERNET_WIFI',
      title: 'Weak Wi-Fi signal in corner study desk',
      description: 'Wi-Fi keeps dropping every few minutes on Bed 1 study desk.',
      priority: 'MEDIUM',
      status: 'IN_PROGRESS',
      assignedTo: 'Campus IT Dept',
      slaHoursRemaining: 32,
      createdAt: '18 Oct 2026, 04:15 PM',
      commentsCount: 1,
    },
    {
      id: 'cmp-03',
      ticketNumber: 'CMP-202610-062',
      category: 'PLUMBING',
      title: 'Leaking washbasin tap fixed',
      description: 'Tap was constantly dripping and causing noise at night.',
      priority: 'LOW',
      status: 'RESOLVED',
      assignedTo: 'Suresh (Plumber)',
      resolvedAt: '16 Oct 2026',
      rating: 5,
      createdAt: '15 Oct 2026, 11:00 AM',
      commentsCount: 3,
    },
  ]);

  const handleCreateComplaint = (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDescription.trim()) return;

    const newTicket = {
      id: `cmp-${Date.now()}`,
      ticketNumber: `CMP-${Date.now().toString().slice(-6)}`,
      category: newCategory,
      title: newTitle,
      description: newDescription,
      priority: newPriority,
      status: 'OPEN',
      assignedTo: 'Assigning to technician...',
      slaHoursRemaining: newPriority === 'URGENT' ? 12 : newPriority === 'HIGH' ? 24 : 48,
      createdAt: 'Just now',
      commentsCount: 0,
    };

    setComplaintsList([newTicket, ...complaintsList]);
    setShowNewModal(false);
    setNewTitle('');
    setNewDescription('');
  };

  const handleRateSubmit = (e) => {
    e.preventDefault();
    if (!selectedTicketForRating) return;

    setComplaintsList((prev) =>
      prev.map((c) =>
        c.id === selectedTicketForRating.id ? { ...c, rating: ratingStars, status: 'CLOSED' } : c
      )
    );
    setShowRatingModal(false);
  };

  const activeTickets = complaintsList.filter(
    (c) =>
      c.status === 'OPEN' ||
      c.status === 'ASSIGNED' ||
      c.status === 'IN_PROGRESS' ||
      c.status === 'REOPENED'
  );
  const resolvedTickets = complaintsList.filter(
    (c) => c.status === 'RESOLVED' || c.status === 'CLOSED'
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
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
                <h1 className="text-2xl font-bold font-heading text-foreground">
                  Complaints & Maintenance
                </h1>
                <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-primary/10 text-primary border border-primary/20">
                  Tracked SLA Timers
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Greenwood Campus · Room B-204 · Service Desk
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-xs hover:opacity-90 transition-opacity shadow-sm self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Raise New Complaint
          </button>
        </div>

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-card border border-border space-y-1 shadow-sm">
            <div className="text-xs text-muted-foreground">Active Tickets</div>
            <div className="text-2xl font-bold text-foreground font-heading">
              {activeTickets.length}
            </div>
            <div className="text-xs text-primary font-medium">All assigned to technicians</div>
          </div>
          <div className="p-5 rounded-2xl bg-card border border-border space-y-1 shadow-sm">
            <div className="text-xs text-muted-foreground">Average SLA</div>
            <div className="text-2xl font-bold text-foreground font-heading">6.4 Hours</div>
            <div className="text-xs text-emerald-600 font-medium">Under 24h campus target</div>
          </div>
          <div className="p-5 rounded-2xl bg-card border border-border space-y-1 shadow-sm">
            <div className="text-xs text-muted-foreground">Resolved This Month</div>
            <div className="text-2xl font-bold text-foreground font-heading">
              {resolvedTickets.length}
            </div>
            <div className="text-xs text-muted-foreground">100% verified by residents</div>
          </div>
          <div className="p-5 rounded-2xl bg-card border border-border space-y-1 shadow-sm">
            <div className="text-xs text-muted-foreground">Satisfaction Score</div>
            <div className="text-2xl font-bold text-foreground font-heading flex items-center gap-1.5">
              4.9 <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
            </div>
            <div className="text-xs text-muted-foreground">Based on verified reviews</div>
          </div>
        </div>

        {/* Status Tabs */}
        <div className="flex items-center gap-3 border-b border-border pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('ACTIVE')}
            className={`pb-2 text-xs font-bold transition-all relative ${
              activeTab === 'ACTIVE'
                ? 'text-primary border-b-2 border-primary -mb-3.5'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Active Tickets ({activeTickets.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('RESOLVED')}
            className={`pb-2 text-xs font-bold transition-all relative ${
              activeTab === 'RESOLVED'
                ? 'text-primary border-b-2 border-primary -mb-3.5'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Past Resolutions ({resolvedTickets.length})
          </button>
        </div>

        {/* Tickets List */}
        <div className="space-y-4">
          {(activeTab === 'ACTIVE' ? activeTickets : resolvedTickets).map((ticket) => (
            <div
              key={ticket.id}
              className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-primary">
                      {ticket.ticketNumber}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground">
                      {ticket.category}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        ticket.priority === 'URGENT' || ticket.priority === 'HIGH'
                          ? 'bg-destructive/10 text-destructive border border-destructive/20'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {ticket.priority} Priority
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-foreground font-heading">
                    {ticket.title}
                  </h3>
                </div>

                {/* Status & SLA Pill */}
                <div className="flex items-center gap-3 self-start sm:self-auto">
                  {ticket.status === 'RESOLVED' ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-700 border border-emerald-500/20">
                      <CheckCircle className="w-4 h-4" />
                      Resolved
                    </span>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-mono font-medium bg-amber-500/10 text-amber-800 border border-amber-500/20">
                        <Clock className="w-3.5 h-3.5 text-amber-700" />
                        {ticket.slaHoursRemaining}h remaining
                      </span>
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
                        {ticket.status}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">{ticket.description}</p>

              <div className="pt-3 border-t border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-muted-foreground">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <User className="w-4 h-4 text-primary" />
                    <span>{ticket.assignedTo}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <ChatCircleText className="w-4 h-4 text-muted-foreground" />
                    <span>{ticket.commentsCount} updates</span>
                  </div>
                </div>

                {ticket.status === 'RESOLVED' && !ticket.rating && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTicketForRating(ticket);
                      setShowRatingModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground font-semibold text-xs hover:opacity-90 transition-opacity shadow-sm"
                  >
                    <Star className="w-3.5 h-3.5" />
                    Rate Resolution & Close
                  </button>
                )}

                {ticket.rating && (
                  <div className="flex items-center gap-1 text-xs text-amber-600 font-semibold">
                    <span>Rated:</span>
                    <div className="flex">
                      {[...Array(ticket.rating)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* New Complaint Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
          <div className="bg-card border border-border rounded-2xl max-w-lg w-full p-6 space-y-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <Wrench className="w-5 h-5 text-primary" />
                <h3 className="text-base font-bold text-foreground">Raise Maintenance Request</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="text-muted-foreground hover:text-foreground p-1"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateComplaint} className="space-y-4 text-xs">
              {/* Category Tiles */}
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Select Category</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'PLUMBING', label: 'Plumbing', icon: Drop },
                    { id: 'ELECTRICAL', label: 'Electrical', icon: Lightning },
                    { id: 'INTERNET_WIFI', label: 'Wi-Fi', icon: WifiHigh },
                    { id: 'CLEANLINESS', label: 'Cleanliness', icon: Broom },
                    { id: 'CARPENTRY', label: 'Carpentry', icon: Wrench },
                    { id: 'OTHER', label: 'Other', icon: WarningCircle },
                  ].map((cat) => {
                    const Icon = cat.icon;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setNewCategory(cat.id)}
                        className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                          newCategory === cat.id
                            ? 'border-primary bg-primary/10 text-primary font-bold'
                            : 'border-border bg-card text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Priority */}
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Priority</label>
                <div className="grid grid-cols-4 gap-2">
                  {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map((pri) => (
                    <button
                      key={pri}
                      type="button"
                      onClick={() => setNewPriority(pri)}
                      className={`py-2 rounded-xl border text-center font-semibold transition-all ${
                        newPriority === pri
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {pri}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title */}
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Summary</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Geyser tripping circuit breaker"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                />
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Detailed Description</label>
                <textarea
                  rows={3}
                  required
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Explain when it started and exact room area..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                />
              </div>

              {/* Photo Upload Note */}
              <div className="p-3 rounded-xl border border-dashed border-border flex items-center justify-center gap-2 text-muted-foreground hover:text-foreground cursor-pointer">
                <Camera className="w-4 h-4 text-primary" />
                <span>Upload Photos / Evidence (Optional)</span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="py-2.5 px-4 border border-border rounded-xl font-semibold text-foreground hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2.5 px-5 bg-primary text-primary-foreground font-semibold rounded-xl hover:opacity-90 transition-opacity shadow-sm"
                >
                  Submit Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Resolution Rating Modal */}
      {showRatingModal && selectedTicketForRating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
          <div className="bg-card border border-border rounded-2xl max-w-sm w-full p-6 space-y-6 shadow-xl text-center">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="text-base font-bold text-foreground">Rate Resolution</h3>
              <button
                type="button"
                onClick={() => setShowRatingModal(false)}
                className="text-muted-foreground hover:text-foreground p-1"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">
                How satisfied are you with the repair of &ldquo;{selectedTicketForRating.title}
                &rdquo;?
              </p>
              <div className="flex justify-center gap-2 py-3">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRatingStars(star)}
                    className="p-1 hover:scale-110 transition-transform"
                  >
                    <Star
                      className={`w-7 h-7 ${
                        star <= ratingStars ? 'fill-amber-500 text-amber-500' : 'text-border'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <textarea
                rows={2}
                value={ratingComment}
                onChange={(e) => setRatingComment(e.target.value)}
                placeholder="Optional feedback for technician..."
                className="w-full px-3 py-2 rounded-xl border border-input bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
              />

              <button
                type="button"
                onClick={handleRateSubmit}
                className="w-full py-2.5 bg-primary text-primary-foreground font-semibold text-xs rounded-xl hover:opacity-90 transition-opacity shadow-sm"
              >
                Submit Satisfaction Rating
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
