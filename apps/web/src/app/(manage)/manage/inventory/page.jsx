// ui-spec: design-system/dormio/pages/owner-dashboard.md
'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

function InventoryManagerContent() {
  const [properties, setProperties] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [summary, setSummary] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState('');

  // 1. Fetch properties
  useEffect(() => {
    async function loadProperties() {
      try {
        const res = await fetch('/api/v1/properties/my-properties');
        if (res.ok) {
          const data = await res.json();
          setProperties(data.properties || []);
          if (data.properties?.[0]?.id) {
            setSelectedPropertyId(data.properties[0].id);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadProperties();
  }, []);

  // 2. Fetch inventory for selected property
  useEffect(() => {
    if (!selectedPropertyId) return;

    let isMounted = true;
    async function loadInventory() {
      try {
        const [sumRes, roomRes] = await Promise.all([
          fetch(`/api/v1/inventory/${selectedPropertyId}/summary`),
          fetch(`/api/v1/inventory/${selectedPropertyId}/rooms`),
        ]);

        if (sumRes.ok && roomRes.ok) {
          const sumData = await sumRes.json();
          const roomData = await roomRes.json();
          if (isMounted) {
            setSummary(sumData.summary);
            setRooms(roomData.rooms || []);
          }
        }
      } catch (err) {
        console.error(err);
      }
    }

    loadInventory();
    return () => {
      isMounted = false;
    };
  }, [selectedPropertyId]);

  // Toggle bed status
  const handleToggleBed = async (bedId, currentStatus) => {
    const newStatus = currentStatus === 'AVAILABLE' ? 'OCCUPIED' : 'AVAILABLE';
    try {
      const res = await fetch(`/api/v1/inventory/${selectedPropertyId}/beds/${bedId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        setActionMessage(`Bed marked as ${newStatus}`);
        setTimeout(() => setActionMessage(''), 3000);
        // Refresh local state
        setRooms((prev) =>
          prev.map((r) => ({
            ...r,
            beds: r.beds.map((b) => (b.id === bedId ? { ...b, status: newStatus } : b)),
          }))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Confirm freshness
  const handleConfirmFreshness = async () => {
    try {
      const res = await fetch(`/api/v1/properties/${selectedPropertyId}/confirm-freshness`, {
        method: 'POST',
      });
      if (res.ok) {
        setActionMessage('Inventory freshness confirmed! Stale badge removed.');
        setTimeout(() => setActionMessage(''), 4000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-canvas py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top bar with Property selector and freshness action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Operator Console
            </span>
            <h1 className="text-2xl font-heading font-bold text-foreground">
              Room & Bed Availability
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Manage bed allocations and update real-time vacancy for seekers.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {properties.length > 0 && (
              <select
                value={selectedPropertyId}
                onChange={(e) => setSelectedPropertyId(e.target.value)}
                className="h-10 px-3 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.kind})
                  </option>
                ))}
              </select>
            )}

            <Button
              onClick={handleConfirmFreshness}
              className="bg-primary hover:opacity-90 text-white text-xs font-semibold py-2 px-4 rounded-xl shadow-sm"
            >
              ✓ Confirm Freshness
            </Button>
          </div>
        </div>

        {actionMessage && (
          <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
            {actionMessage}
          </div>
        )}

        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-xs font-medium text-slate-500">Total Beds</span>
            <p className="text-2xl font-bold font-heading text-foreground mt-1">
              {summary?.totalBeds || 0}
            </p>
            <span className="text-xs text-slate-400">Total capacity</span>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-xs font-medium text-slate-500">Occupied</span>
            <p className="text-2xl font-bold font-heading text-slate-800 mt-1">
              {summary?.occupiedBeds || 0}
            </p>
            <span className="text-xs text-emerald-600 font-medium">
              {summary?.occupancyRatePercent || 0}% filled
            </span>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-xs font-medium text-slate-500">Available Beds</span>
            <p className="text-2xl font-bold font-heading text-primary mt-1">
              {summary?.availableBeds || 0}
            </p>
            <span className="text-xs text-orange-600 font-medium">Ready for move-in</span>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-xs font-medium text-slate-500">Freshness Status</span>
            <p className="text-base font-bold font-heading text-emerald-700 mt-2">Verified Fresh</p>
            <span className="text-xs text-slate-400">Weekly check active</span>
          </div>
        </div>

        {/* Room & Bed Inventory Matrix */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-heading font-bold text-foreground">Room Inventory</h2>
            <Link
              href="/owner/properties/new"
              className="text-xs font-semibold text-primary hover:underline"
            >
              + Create New Listing
            </Link>
          </div>

          {rooms.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-xs">
              No rooms configured yet for this property. Add rooms via the listing wizard.
            </div>
          ) : (
            <div className="space-y-4">
              {rooms.map((room) => (
                <div
                  key={room.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                    <div className="flex items-center gap-3">
                      <span className="font-heading font-bold text-base text-foreground">
                        Room {room.roomNumber}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-orange-100 text-orange-800">
                        {room.sharingType}
                      </span>
                      <span className="text-xs text-slate-500 font-medium">
                        ₹{(room.rentMonthlyPaise / 100).toLocaleString('en-IN')}/mo
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-600">
                      {room.availableBeds} of {room.totalBeds} beds vacant
                    </span>
                  </div>

                  {/* Bed chips */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-3">
                    {room.beds.map((bed) => (
                      <div
                        key={bed.id}
                        className={`p-3 rounded-xl border text-xs flex items-center justify-between transition-all ${
                          bed.status === 'AVAILABLE'
                            ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                            : 'bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        <div>
                          <p className="font-bold">{bed.bedNumber}</p>
                          <p className="text-xs opacity-75">{bed.status}</p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleToggleBed(bed.id, bed.status)}
                          className="h-7 text-xs px-2 bg-white"
                        >
                          {bed.status === 'AVAILABLE' ? 'Mark Occupied' : 'Mark Available'}
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function InventoryManagerPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
          <div className="text-sm text-slate-500">Loading inventory...</div>
        </div>
      }
    >
      <InventoryManagerContent />
    </Suspense>
  );
}
