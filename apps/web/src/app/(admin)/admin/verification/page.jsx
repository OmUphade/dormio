// ui-spec: design-system/dormio/pages/admin-verification.md
'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

function AdminVerificationContent() {
  const [activeTab, setActiveTab] = useState('listings'); // 'listings' | 'kyc'
  const [pendingListings, setPendingListings] = useState([]);
  const [pendingKyc, setPendingKyc] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [listRes, kycRes] = await Promise.all([
        fetch('/api/v1/moderation/listings'),
        fetch('/api/v1/moderation/kyc'),
      ]);

      if (listRes.ok) {
        const d = await listRes.json();
        setPendingListings(d.pendingListings || []);
      }
      if (kycRes.ok) {
        const d = await kycRes.json();
        setPendingKyc(d.pendingKyc || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleReviewListing = async (listingId, approved) => {
    try {
      const res = await fetch(`/api/v1/moderation/listings/${listingId}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approved, reason: approved ? null : 'Incomplete documentation' }),
      });

      if (res.ok) {
        setMessage(`Listing ${approved ? 'Approved & Published' : 'Rejected'}`);
        setTimeout(() => setMessage(''), 3000);
        loadData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleReviewKyc = async (orgId, approved) => {
    try {
      const res = await fetch(`/api/v1/moderation/kyc/${orgId}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approved, notes: approved ? 'Documents verified' : 'Rejected' }),
      });

      if (res.ok) {
        setMessage(`Owner KYC ${approved ? 'Verified' : 'Rejected'}`);
        setTimeout(() => setMessage(''), 3000);
        loadData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-canvas py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Backoffice Console
            </span>
            <h1 className="text-2xl font-heading font-bold text-foreground">
              Verification & Moderation Queue
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Review incoming owner registrations and verify property listings before public
              display.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('listings')}
              className={`px-4 py-2 text-xs font-semibold rounded-xl border transition-all ${
                activeTab === 'listings'
                  ? 'bg-primary text-white border-primary shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              Listings Pending ({pendingListings.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('kyc')}
              className={`px-4 py-2 text-xs font-semibold rounded-xl border transition-all ${
                activeTab === 'kyc'
                  ? 'bg-primary text-white border-primary shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              Owner KYC ({pendingKyc.length})
            </button>
          </div>
        </div>

        {message && (
          <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
            {message}
          </div>
        )}

        {/* Tab 1: Listings Queue */}
        {activeTab === 'listings' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-200">
              <h2 className="text-base font-heading font-bold text-foreground">
                Property Listings Pending Verification
              </h2>
            </div>

            {pendingListings.length === 0 ? (
              <div className="text-center py-12 text-xs text-slate-500">
                All clear! No property listings are waiting in the review queue.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {pendingListings.map((item) => (
                  <div
                    key={item.id}
                    className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-heading font-bold text-base text-foreground">
                          {item.title}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-primary font-semibold">
                          {item.propertyKind}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                          {item.genderPolicy}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Property: {item.propertyName} · Starting Rent: ₹
                        {(item.minRentPaise / 100).toLocaleString('en-IN')}/mo
                      </p>
                      <p className="text-xs text-slate-400">
                        Slug: /{item.slug} · Submitted on{' '}
                        {new Date(item.updatedAt).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleReviewListing(item.id, true)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-xl"
                      >
                        ✓ Approve & Publish
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleReviewListing(item.id, false)}
                        className="text-red-600 hover:bg-red-50 border-red-200 text-xs font-semibold px-4 py-2 rounded-xl"
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Owner KYC Queue */}
        {activeTab === 'kyc' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-200">
              <h2 className="text-base font-heading font-bold text-foreground">
                Owner Organizations Pending KYC
              </h2>
            </div>

            {pendingKyc.length === 0 ? (
              <div className="text-center py-12 text-xs text-slate-500">
                All clear! No owner KYC verifications are pending.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {pendingKyc.map((org) => (
                  <div
                    key={org.id}
                    className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-heading font-bold text-base text-foreground">
                          {org.name}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-semibold">
                          {org.kind}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 font-mono">
                        UPI ID: {org.upiId || 'Not configured'}
                      </p>
                      <p className="text-xs text-slate-400">
                        Created on {new Date(org.createdAt).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleReviewKyc(org.id, true)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-xl"
                      >
                        ✓ Verify Owner
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleReviewKyc(org.id, false)}
                        className="text-red-600 hover:bg-red-50 border-red-200 text-xs font-semibold px-4 py-2 rounded-xl"
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminVerificationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
          <div className="text-sm text-slate-500">Loading moderation queue...</div>
        </div>
      }
    >
      <AdminVerificationContent />
    </Suspense>
  );
}
