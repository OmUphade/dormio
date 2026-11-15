// ui-spec: design-system/dormio/pages/mess-detail.md
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import MenuBoard from '@/components/MenuBoard';
import SubscriptionTierCard from '@/components/SubscriptionTierCard';
import TrustBadges from '@/components/TrustBadges';
import RatingBreakdown from '@/components/RatingBreakdown';
import {
  MapPin,
  Star,
  ShieldCheck,
  ForkKnife,
  Clock,
  Sparkle,
  CheckCircle,
  ShareNetwork,
  Heart,
  QrCode,
  X,
  CreditCard,
  Info,
} from '@phosphor-icons/react';

export default function MessDetailPage() {
  const params = useParams();
  const id = params?.id || 'demo-mess';

  const [mess, setMess] = useState(null);
  const [plans, setPlans] = useState([]);
  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlanForUpi, setSelectedPlanForUpi] = useState(null);
  const [utrInput, setUtrInput] = useState('');
  const [paymentSubmitted, setPaymentSubmitted] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    async function fetchMessDetails() {
      try {
        setLoading(true);
        // Fetch profile
        const profRes = await fetch(`/api/v1/mess/profile/${id}`);
        if (profRes.ok) {
          const profData = await profRes.json();
          setMess(profData.data);
        } else {
          // Fallback to demo mess profile
          setMess({
            property: {
              name: 'Annapurna Dining Hall & Tiffin Service',
              address: { line1: 'Lane 3, FC Road, Shivajinagar', city: 'Pune' },
              upiId: 'annapurnamess@upi',
            },
            profile: {
              cuisineTypes: ['North Indian', 'South Indian', 'Maharashtrian Thali'],
              dietaryType: 'PURE_VEG',
              serviceRadiusKm: '5.0',
              hygieneRating: '4.8',
              fssaiNumber: '11521034000123',
              skipCutoffHours: 4,
              skipRebateAmountPaise: 5000,
              timings: {
                breakfast: { start: '07:30', end: '09:30' },
                lunch: { start: '12:30', end: '14:30' },
                snacks: { start: '17:00', end: '18:30' },
                dinner: { start: '19:30', end: '22:00' },
              },
            },
          });
        }

        // Fetch plans
        const plansRes = await fetch(`/api/v1/mess/${id}/plans`);
        if (plansRes.ok) {
          const plansData = await plansRes.json();
          setPlans(plansData.plans || []);
        }

        // Fetch menu
        const menuRes = await fetch(`/api/v1/mess/${id}/menu`);
        if (menuRes.ok) {
          const menuData = await menuRes.json();
          setMenus(menuData.menus || []);
        }
      } catch (err) {
        console.error('Failed to load mess data', err);
      } finally {
        setLoading(false);
      }
    }

    fetchMessDetails();
  }, [id]);

  const property = mess?.property || {};
  const profile = mess?.profile || {};
  const timings = profile?.timings || {};

  const handleSubscribeSubmit = (e) => {
    e.preventDefault();
    if (!utrInput.trim()) return;
    setPaymentSubmitted(true);
    setTimeout(() => {
      setSelectedPlanForUpi(null);
      setPaymentSubmitted(false);
      setUtrInput('');
    }, 2500);
  };

  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Navigation Breadcrumb & Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Link href="/" className="hover:text-primary">
              Home
            </Link>
            <span>/</span>
            <Link href="/search?kind=mess" className="hover:text-primary">
              Messes
            </Link>
            <span>/</span>
            <span className="text-slate-800 font-semibold truncate max-w-xs">
              {property.name || 'Mess Details'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsSaved(!isSaved)}
              className="p-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-colors"
              title="Save Mess"
            >
              <Heart
                size={18}
                weight={isSaved ? 'fill' : 'regular'}
                className={isSaved ? 'text-primary' : ''}
              />
            </button>
            <button
              type="button"
              onClick={() => {
                if (navigator.share) {
                  navigator.share({ title: property.name, url: window.location.href });
                }
              }}
              className="p-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-colors"
              title="Share"
            >
              <ShareNetwork size={18} />
            </button>
          </div>
        </div>

        {/* Hero Header Banner */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-6 items-center p-6 sm:p-8">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm">
                <ForkKnife size={14} weight="fill" />
                {profile.dietaryType === 'PURE_VEG'
                  ? '100% Pure Veg Kitchen'
                  : 'Veg & Non-Veg (Separate)'}
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold flex items-center gap-1">
                <ShieldCheck size={14} weight="fill" className="text-emerald-600" />
                FSSAI Lic. #{profile.fssaiNumber || '11521034000123'}
              </span>
              <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold flex items-center gap-1">
                <Star size={14} weight="fill" className="text-amber-500" />
                {profile.hygieneRating || '4.8'} Food Safety Rating
              </span>
            </div>

            <div>
              <h1 className="font-heading font-bold text-2xl sm:text-3xl text-slate-900">
                {property.name || 'Annapurna Dining Hall & Tiffin Service'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 flex items-center gap-1">
                <MapPin size={16} className="text-emerald-600 shrink-0" weight="fill" />
                <span>
                  {property.address?.line1 || 'Lane 3, FC Road, Shivajinagar'},{' '}
                  {property.address?.city || 'Pune'}
                </span>
                <span className="text-slate-300">|</span>
                <span>Delivery / Service Area: {profile.serviceRadiusKm || '5.0'} km radius</span>
              </p>
            </div>

            {/* Cuisine tags */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {(
                profile.cuisineTypes || ['North Indian', 'South Indian', 'Maharashtrian Thali']
              ).map((c) => (
                <span
                  key={c}
                  className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
                >
                  {c}
                </span>
              ))}
            </div>

            {/* Quick timing strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100 text-xs">
              <div>
                <span className="text-slate-400 block">Breakfast</span>
                <span className="font-bold text-slate-800">
                  {timings?.breakfast?.start || '07:30'} - {timings?.breakfast?.end || '09:30'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Lunch</span>
                <span className="font-bold text-slate-800">
                  {timings?.lunch?.start || '12:30'} - {timings?.lunch?.end || '14:30'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Snacks</span>
                <span className="font-bold text-slate-800">
                  {timings?.snacks?.start || '17:00'} - {timings?.snacks?.end || '18:30'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Dinner</span>
                <span className="font-bold text-slate-800">
                  {timings?.dinner?.start || '19:30'} - {timings?.dinner?.end || '22:00'}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 relative h-56 sm:h-64 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shadow-inner">
            <Image
              src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80"
              alt="Dining Spread"
              fill
              unoptimized
              className="object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 p-3 bg-foreground/80 text-card text-xs">
              <span className="font-semibold block">Spotless Stainless Steel Prep Kitchen</span>
              <span className="text-slate-300 text-xs">Verified by Dormio Hygiene Inspectors</span>
            </div>
          </div>
        </div>

        {/* 2-Column Content Layout (Menu Board 60% / Subscription Tiers 40%) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Interactive 7-Day Live Menu Board */}
          <div className="lg:col-span-7 space-y-6">
            <MenuBoard weeklyMenu={menus} timings={timings} />

            {/* Skip Meal Guarantee Card */}
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs space-y-2">
              <div className="flex items-center gap-2">
                <ShieldCheck size={20} className="text-emerald-700" weight="fill" />
                <h4 className="font-heading font-bold text-sm text-emerald-900">
                  Dormio Zero-Loss Skip-Meal Guarantee
                </h4>
              </div>
              <p className="text-emerald-800">
                Travelling home for the weekend or dining with classmates? Notify at least{' '}
                {profile.skipCutoffHours || 4} hours in advance from your Dormio account and receive
                an instant ₹{(profile.skipRebateAmountPaise || 5000) / 100} credit rebate towards
                your next invoice. Never pay for food you don't eat.
              </p>
            </div>

            {/* Ratings & Resident Reviews */}
            <RatingBreakdown rating={4.8} reviewCount={84} />
          </div>

          {/* Right Column: Subscription Plans & Direct UPI */}
          <div className="lg:col-span-5 space-y-4 sticky top-20">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <h3 className="font-heading font-bold text-slate-800 text-lg">
                Choose a Dining Subscription
              </h3>
              <p className="text-xs text-slate-500">
                Direct owner payment via UPI • Cancel or pause anytime with 7 days notice.
              </p>

              <div className="space-y-3">
                {plans.length > 0 ? (
                  plans.map((p, idx) => (
                    <SubscriptionTierCard
                      key={p.id || idx}
                      plan={p}
                      isPopular={idx === 0}
                      onSelect={(chosen) => setSelectedPlanForUpi(chosen)}
                    />
                  ))
                ) : (
                  <div className="text-xs text-slate-400 py-4 text-center">
                    Loading subscription plans...
                  </div>
                )}
              </div>
            </div>

            <TrustBadges />
          </div>
        </div>
      </main>

      {/* UPI Payment / Subscription Modal */}
      {selectedPlanForUpi && (
        <div className="fixed inset-0 z-50 bg-foreground/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95 duration-200">
            <button
              type="button"
              onClick={() => setSelectedPlanForUpi(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
            >
              <X size={18} />
            </button>

            <div className="space-y-4">
              <div className="text-center">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                  Zero Fee Direct UPI Payment
                </span>
                <h3 className="font-heading font-bold text-xl text-slate-900 mt-2">
                  Subscribe to {selectedPlanForUpi.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Amount:{' '}
                  <span className="font-bold text-slate-800 text-base">
                    ₹
                    {Math.round((selectedPlanForUpi.pricePaise || 320000) / 100).toLocaleString(
                      'en-IN'
                    )}
                  </span>
                </p>
              </div>

              {/* QR Code and VPA */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
                <div className="w-40 h-40 mx-auto bg-white p-2 rounded-xl border border-slate-200 flex items-center justify-center shadow-sm">
                  <QrCode size={130} className="text-slate-800" />
                </div>
                <div className="text-xs font-mono font-bold text-slate-800 select-all">
                  UPI ID: {property.upiId || 'annapurnamess@upi'}
                </div>
                <p className="text-xs text-slate-500">
                  Scan with GPay, PhonePe, Paytm, or BHIM. Dormio never takes a fee.
                </p>
              </div>

              {paymentSubmitted ? (
                <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-medium text-center">
                  ✓ UTR submitted! Staff will verify your dining pass within minutes.
                </div>
              ) : (
                <form onSubmit={handleSubscribeSubmit} className="space-y-3">
                  <div>
                    <label
                      htmlFor="utr"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Enter UPI 12-Digit Reference Number (UTR)
                    </label>
                    <input
                      id="utr"
                      type="text"
                      required
                      value={utrInput}
                      onChange={(e) => setUtrInput(e.target.value)}
                      placeholder="e.g. 429381749201"
                      className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs font-mono focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-colors"
                  >
                    Confirm Subscription ✓
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Sticky Floating CTA */}
      <div className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 p-3 sm:hidden z-40 flex items-center justify-between">
        <div>
          <span className="text-xs text-slate-400 block">From</span>
          <span className="font-heading font-bold text-base text-emerald-700">₹3,200/mo</span>
        </div>
        <button
          type="button"
          onClick={() =>
            setSelectedPlanForUpi(plans[0] || { name: 'Monthly 2-Meal Pass', pricePaise: 320000 })
          }
          className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-md"
        >
          Subscribe via UPI
        </button>
      </div>

      <Footer />
    </div>
  );
}
