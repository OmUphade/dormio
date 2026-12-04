// ui-spec: design-system/dormio/pages/my-stay.md
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ResidentTodayMenu from '@/components/ResidentTodayMenu';
import { saveCachedStayResource, getCachedStayResource } from '@/lib/offline-store';
import {
  QrCode,
  ForkKnife,
  CurrencyInr,
  Clock,
  CheckCircle,
  WarningCircle,
  Bell,
  Wrench,
  ShieldCheck,
  DoorOpen,
  ArrowRight,
  Star,
  CaretRight,
  User,
} from '@phosphor-icons/react';

export default function MyStayPage() {
  const [showQrModal, setShowQrModal] = useState(false);
  const [showSkipModal, setShowSkipModal] = useState(false);
  const [showRateModal, setShowRateModal] = useState(false);
  const [selectedMealToSkip, setSelectedMealToSkip] = useState('LUNCH');
  const [skipSubmitted, setSkipSubmitted] = useState(false);
  const [rateRating, setRateRating] = useState(5);
  const [rateComment, setRateComment] = useState('');
  const [rateSubmitted, setRateSubmitted] = useState(false);
  const [showVacateModal, setShowVacateModal] = useState(false);
  const [qrSecondsLeft, setQrSecondsLeft] = useState(58);
  const [qrToken, setQrToken] = useState('DRM-PASS-8888-A9F2');
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const syncOfflineCache = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setIsOffline(true);
        const cached = await getCachedStayResource('STAY_QR_AND_MENU');
        if (cached?.data?.qrToken) setQrToken(cached.data.qrToken);
      } else {
        setIsOffline(false);
        await saveCachedStayResource('STAY_QR_AND_MENU', { qrToken, propertyId: 'hostel-001' });
      }
    };
    syncOfflineCache();
    window.addEventListener('online', syncOfflineCache);
    window.addEventListener('offline', syncOfflineCache);
    return () => {
      window.removeEventListener('online', syncOfflineCache);
      window.removeEventListener('offline', syncOfflineCache);
    };
  }, [qrToken]);

  useEffect(() => {
    if (!showQrModal) return;
    const interval = setInterval(() => {
      setQrSecondsLeft((prev) => {
        if (prev <= 1) {
          setQrToken(
            `DRM-PASS-${Math.floor(1000 + Math.random() * 9000)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`
          );
          return 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [showQrModal]);
  const [vacateDate, setVacateDate] = useState('');
  const [vacateReason, setVacateReason] = useState('');
  const [vacateSubmitted, setVacateSubmitted] = useState(false);

  // Mock resident & stay data
  const resident = {
    name: 'Omkar Uphade',
    room: 'Room 304',
    bed: 'Bed B',
    property: 'Sunrise Scholars Hostel',
    propertyId: 'hostel-001',
    outpassStatus: 'IN_CAMPUS',
  };

  // Mock linked mess data
  const linkedMess = {
    id: 'mess-001',
    name: 'Annapurna Campus Dining',
    distance: 'Within hostel campus (Ground Floor)',
    dietaryType: 'VEG_NON_VEG',
    hygieneRating: '4.8',
    isSubscribed: true,
    planName: 'Flexi 30-Meal Plan',
    remainingMeals: 18,
    skipCutoffHours: 4,
    skipRebateAmount: '₹50',
  };

  const handleSkipSubmit = (e) => {
    e.preventDefault();
    setSkipSubmitted(true);
    setTimeout(() => {
      setShowSkipModal(false);
      setSkipSubmitted(false);
    }, 1500);
  };

  const handleRateSubmit = (e) => {
    e.preventDefault();
    setRateSubmitted(true);
    setTimeout(() => {
      setShowRateModal(false);
      setRateSubmitted(false);
    }, 1500);
  };

  const handleVacateSubmit = (e) => {
    e.preventDefault();
    setVacateSubmitted(true);
    setTimeout(() => {
      setShowVacateModal(false);
      setVacateSubmitted(false);
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Welcome & Resident Identity Banner */}
        <div className="bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 border-2 border-primary/20 flex items-center justify-center text-primary font-bold text-2xl">
              OU
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Active Resident
                </span>
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <DoorOpen className="w-3.5 h-3.5" />
                  In Campus
                </span>
              </div>
              <h1 className="text-2xl font-bold text-foreground mt-1">
                Welcome back, {resident.name}
              </h1>
              <p className="text-sm text-muted-foreground">
                {resident.property} · {resident.room}, {resident.bed}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity shadow-sm"
            >
              <QrCode className="w-5 h-5" />
              Show Gate & Meal Pass
            </button>
          </div>
        </div>

        {/* 2-Column Resident Deck */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Column: Linked Mess & Meals (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            {/* Linked Mess Hub Card */}
            <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                    <ForkKnife className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-muted text-foreground">
                        Hostel Partner Mess
                      </span>
                      <span className="text-xs text-emerald-700 font-medium">
                        ★ {linkedMess.hygieneRating} FSSAI Verified
                      </span>
                    </div>
                    <h2 className="text-lg font-bold text-foreground mt-0.5">{linkedMess.name}</h2>
                    <p className="text-xs text-muted-foreground">{linkedMess.distance}</p>
                  </div>
                </div>

                {linkedMess.isSubscribed ? (
                  <div className="text-right sm:text-right bg-muted/50 p-3 rounded-xl border border-border">
                    <div className="text-xs font-semibold text-foreground">
                      {linkedMess.planName}
                    </div>
                    <div className="text-xs text-emerald-700 font-bold mt-0.5">
                      {linkedMess.remainingMeals} meals remaining
                    </div>
                  </div>
                ) : (
                  <Link
                    href={`/messes/${linkedMess.id}`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90"
                  >
                    Subscribe to Mess
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>

              {/* Today's Live Menu Board */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <Clock className="w-4 h-4 text-primary" />
                    Today&apos;s Dining Hall Menu
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSkipModal(true)}
                      className="text-xs font-medium px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-muted text-foreground transition-colors"
                    >
                      Skip Meal (Get ₹50 Credit)
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRateModal(true)}
                      className="text-xs font-medium px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-muted text-foreground transition-colors"
                    >
                      Rate Meal ★
                    </button>
                  </div>
                </div>

                <ResidentTodayMenu
                  skipCutoffHours={linkedMess.skipCutoffHours}
                  onSkipClick={() => setShowSkipModal(true)}
                  onRateClick={() => setShowRateModal(true)}
                />
              </div>
            </div>

            {/* Quick Action Matrix */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Link
                href="/manage/mess/scan"
                className="p-4 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-center space-y-2 shadow-sm"
              >
                <div className="w-10 h-10 mx-auto rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                  <QrCode className="w-5 h-5" />
                </div>
                <div className="text-xs font-bold text-foreground">Dining Pass</div>
                <div className="text-xs text-muted-foreground">Scan at counter</div>
              </Link>

              <div className="p-4 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-center space-y-2 shadow-sm cursor-pointer">
                <div className="w-10 h-10 mx-auto rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CurrencyInr className="w-5 h-5" />
                </div>
                <div className="text-xs font-bold text-foreground">Pay Rent</div>
                <div className="text-xs text-emerald-600 font-medium">All Clear</div>
              </div>

              <div className="p-4 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-center space-y-2 shadow-sm cursor-pointer">
                <div className="w-10 h-10 mx-auto rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Wrench className="w-5 h-5" />
                </div>
                <div className="text-xs font-bold text-foreground">Maintenance</div>
                <div className="text-xs text-muted-foreground">Raise Request</div>
              </div>

              <div className="p-4 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-center space-y-2 shadow-sm cursor-pointer">
                <div className="w-10 h-10 mx-auto rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <DoorOpen className="w-5 h-5" />
                </div>
                <div className="text-xs font-bold text-foreground">Outpass</div>
                <div className="text-xs text-muted-foreground">Request Leave</div>
              </div>
            </div>
          </div>

          {/* Sidebar Column: Announcements & Notices (4 cols) */}
          <div className="lg:col-span-4 space-y-6">
            {/* Campus Notices */}
            <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-primary" />
                <h3 className="text-sm font-bold text-foreground">Hostel & Mess Notices</h3>
              </div>

              <div className="space-y-3">
                <div className="p-3 bg-muted/40 border border-border rounded-xl space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                    <span>Sunday Feast Lunch</span>
                    <span className="text-xs text-primary font-bold">New</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Annapurna Mess will serve Special Feast Lunch with live dosa counter this Sunday
                    from 12:30 PM.
                  </p>
                </div>

                <div className="p-3 bg-muted/40 border border-border rounded-xl space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                    <span>Gate Curfew Notice</span>
                    <span className="text-xs text-muted-foreground">Yesterday</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Hostel entry gates close strictly at 10:00 PM on weekdays.
                  </p>
                </div>
              </div>
            </div>

            {/* Emergency & Warden Contacts */}
            <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <h3 className="text-sm font-bold text-foreground">Support & Assistance</h3>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-border">
                  <span className="text-muted-foreground">Hostel Warden:</span>
                  <span className="font-semibold text-foreground">+91 98200 11223</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-border">
                  <span className="text-muted-foreground">Mess Manager:</span>
                  <span className="font-semibold text-foreground">+91 98200 44556</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-muted-foreground">Security Desk:</span>
                  <span className="font-semibold text-foreground">Ext. 101</span>
                </div>
              </div>
            </div>

            {/* House Rules & Stay Policies */}
            <div className="bg-card border border-border rounded-2xl p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-foreground">House Rules & Curfew</h3>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>Curfew: Gate closes strictly at 10:00 PM on weekdays.</span>
                </li>
                <li className="flex items-start gap-2">
                  <User className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>Visitors: Allowed in common lounge only (08:00 AM - 08:00 PM).</span>
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Quiet Hours: 11:00 PM - 06:00 AM in all corridors.</span>
                </li>
              </ul>
              <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
                <a
                  href="/docs/agreements/AGR-SAMPLE.pdf"
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary font-semibold hover:underline"
                >
                  Download Agreement PDF ↓
                </a>
                <button
                  type="button"
                  onClick={() => setShowVacateModal(true)}
                  className="text-muted-foreground hover:text-foreground font-medium"
                >
                  Vacate Notice
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* QR Gate Pass Modal */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
          <div className="bg-card border border-border rounded-2xl max-w-sm w-full p-6 space-y-6 shadow-xl text-center">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="text-base font-bold text-foreground">Digital Pass & QR Token</h3>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="text-xs text-muted-foreground hover:text-foreground p-1"
              >
                ✕ Close
              </button>
            </div>

            <div className="space-y-3">
              <div className="w-48 h-48 mx-auto bg-muted border-2 border-primary/40 rounded-xl flex items-center justify-center shadow-inner relative">
                <QrCode className="w-36 h-36 text-primary" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-mono font-bold text-foreground">{qrToken}</p>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-security/10 text-security text-xs font-semibold">
                  <span className="w-2 h-2 rounded-full bg-security animate-ping" />
                  <span>Rotating pass · {qrSecondsLeft}s remaining</span>
                </div>
              </div>
            </div>

            <div className="text-xs text-left bg-muted/40 p-3 rounded-lg border border-border space-y-1">
              <div className="font-semibold text-foreground">{resident.name}</div>
              <div className="text-muted-foreground">
                {resident.property} · {resident.room}
              </div>
              <div className="text-emerald-700 font-medium">
                Valid for Entry Gate & Mess Counter
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              className="w-full py-2.5 bg-primary text-primary-foreground font-semibold text-sm rounded-xl hover:opacity-90 transition-opacity"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Skip Meal Modal */}
      {showSkipModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
          <div className="bg-card border border-border rounded-2xl max-w-md w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <ForkKnife className="w-5 h-5 text-primary" />
                Skip Meal & Receive Rebate Credit
              </h3>
              <button
                type="button"
                onClick={() => setShowSkipModal(false)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                ✕
              </button>
            </div>

            {skipSubmitted ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-2 text-emerald-800">
                <CheckCircle className="w-8 h-8 mx-auto text-emerald-600" />
                <div className="text-sm font-bold">Meal Skip Confirmed!</div>
                <p className="text-xs">
                  ₹50 rebate will be automatically credited to your monthly mess invoice.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSkipSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    Select Meal Slot to Cancel
                  </label>
                  <select
                    value={selectedMealToSkip}
                    onChange={(e) => setSelectedMealToSkip(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-background text-foreground"
                  >
                    <option value="LUNCH">Lunch (Today, 12:30 PM)</option>
                    <option value="DINNER">Dinner (Today, 07:30 PM)</option>
                    <option value="FULL_DAY">Full Day (Tomorrow)</option>
                  </select>
                </div>

                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 space-y-1">
                  <div className="font-semibold flex items-center gap-1">
                    <WarningCircle className="w-4 h-4 text-amber-700" />
                    Cutoff Policy: 4 Hours Before Service
                  </div>
                  <p>
                    Canceling before the cutoff guarantees a ₹50 credit. Submitting late cannot be
                    refunded as food preparation has started.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowSkipModal(false)}
                    className="px-4 py-2 border border-border rounded-lg text-xs font-semibold text-foreground hover:bg-muted"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-xs font-semibold hover:opacity-90"
                  >
                    Confirm Meal Skip
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Rate Meal Modal */}
      {showRateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
          <div className="bg-card border border-border rounded-2xl max-w-md w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-500" />
                Rate Today&apos;s Meal
              </h3>
              <button
                type="button"
                onClick={() => setShowRateModal(false)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                ✕
              </button>
            </div>

            {rateSubmitted ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-2 text-emerald-800">
                <CheckCircle className="w-8 h-8 mx-auto text-emerald-600" />
                <div className="text-sm font-bold">Feedback Submitted!</div>
                <p className="text-xs">
                  Thank you! Your feedback helps the kitchen maintain food quality.
                </p>
              </div>
            ) : (
              <form onSubmit={handleRateSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-foreground mb-2">
                    Rating (1 to 5 Stars)
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRateRating(star)}
                        className={`text-2xl ${
                          star <= rateRating ? 'text-amber-500' : 'text-muted'
                        }`}
                      >
                        ★
                      </button>
                    ))}
                    <span className="text-xs font-semibold text-foreground ml-2">
                      {rateRating} / 5
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    Comments or Dish Suggestions
                  </label>
                  <textarea
                    rows={3}
                    value={rateComment}
                    onChange={(e) => setRateComment(e.target.value)}
                    placeholder="e.g. Loved the paneer curry, dal was well seasoned..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowRateModal(false)}
                    className="px-4 py-2 border border-border rounded-lg text-xs font-semibold text-foreground hover:bg-muted"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-xs font-semibold hover:opacity-90"
                  >
                    Submit Feedback
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Vacate Notice Modal */}
      {showVacateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
          <div className="bg-card border border-border rounded-2xl max-w-md w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="text-base font-bold text-foreground">Serve Vacate Notice</h3>
              <button
                type="button"
                onClick={() => setShowVacateModal(false)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                ✕
              </button>
            </div>

            {vacateSubmitted ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-2 text-emerald-800">
                <CheckCircle className="w-8 h-8 mx-auto text-emerald-600" />
                <div className="text-sm font-bold">Notice Submitted</div>
                <p className="text-xs">
                  Your vacate notice has been served to the hostel management. Deposit refund
                  inspection will be scheduled on your vacate date.
                </p>
              </div>
            ) : (
              <form onSubmit={handleVacateSubmit} className="space-y-4">
                <div className="p-3 bg-muted/50 border border-border rounded-xl text-xs space-y-1">
                  <div className="font-semibold text-foreground">Policy: 30-Day Notice Period</div>
                  <p className="text-muted-foreground">
                    Serving notice ahead of time ensures full security deposit return minus utility
                    dues.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    Planned Move-out Date
                  </label>
                  <input
                    type="date"
                    required
                    value={vacateDate}
                    onChange={(e) => setVacateDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    Reason for Move-out
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={vacateReason}
                    onChange={(e) => setVacateReason(e.target.value)}
                    placeholder="e.g. Completed academic semester, moving to new college..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowVacateModal(false)}
                    className="px-4 py-2 border border-border rounded-lg text-xs font-semibold text-foreground hover:bg-muted"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-xs font-semibold hover:opacity-90"
                  >
                    Submit Vacate Notice
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
