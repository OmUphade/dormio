'use client';

import React from 'react';
import { CheckCircle, ShieldCheck, QrCode } from '@phosphor-icons/react';

export default function SubscriptionTierCard({ plan, isPopular = false, onSelect }) {
  const priceRupees = Math.round(
    (plan.pricePaise || (plan.price ? plan.price * 100 : 320000)) / 100
  );
  const perMealCost = plan.mealCount ? Math.round(priceRupees / plan.mealCount) : null;

  return (
    <div
      className={`p-5 rounded-2xl border transition-all relative flex flex-col justify-between ${
        isPopular
          ? 'border-emerald-600 bg-white ring-2 ring-emerald-600 shadow-md'
          : 'border-slate-200 bg-white hover:border-slate-300 shadow-sm'
      }`}
    >
      {isPopular && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider px-3 py-0.5 rounded-full shadow-sm">
          Most Popular Pass
        </span>
      )}

      <div>
        <div className="flex items-start justify-between gap-2 mb-2">
          <div>
            <h4 className="font-heading font-bold text-base text-slate-800">{plan.name}</h4>
            <p className="text-xs text-slate-500 mt-0.5">{plan.description}</p>
          </div>
          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 uppercase">
            {plan.planType}
          </span>
        </div>

        <div className="my-4">
          <div className="flex items-baseline gap-1">
            <span className="text-xs text-slate-500">₹</span>
            <span className="font-heading font-bold text-2xl text-slate-900">
              {priceRupees.toLocaleString('en-IN')}
            </span>
            <span className="text-xs text-slate-500">
              {plan.planType === 'MONTHLY'
                ? '/month'
                : plan.planType === 'TRIAL'
                  ? '/trial'
                  : ' total'}
            </span>
          </div>
          {perMealCost && (
            <p className="text-xs text-emerald-700 font-medium mt-0.5">
              Approx. ₹{perMealCost} per nutritious meal
            </p>
          )}
        </div>

        <div className="space-y-2 pt-3 border-t border-slate-100 text-xs text-slate-600 mb-6">
          <div className="flex items-center gap-2">
            <CheckCircle size={14} className="text-emerald-600 shrink-0" weight="fill" />
            <span>
              Meals included:{' '}
              {Array.isArray(plan.mealsIncluded)
                ? plan.mealsIncluded.join(' + ')
                : 'Lunch & Dinner'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle size={14} className="text-emerald-600 shrink-0" weight="fill" />
            <span>Dormio Skip-Meal Rebate Guarantee eligible</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle size={14} className="text-emerald-600 shrink-0" weight="fill" />
            <span>QR contactless counter check-in</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck size={14} className="text-emerald-600 shrink-0" weight="fill" />
            <span>Direct owner UPI • Zero platform convenience fee</span>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onSelect && onSelect(plan)}
        className={`w-full py-2.5 px-4 rounded-xl font-semibold text-xs transition-all flex items-center justify-center gap-2 shadow-sm ${
          isPopular
            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
            : 'bg-slate-900 hover:bg-slate-800 text-white'
        }`}
      >
        <QrCode size={16} weight="bold" />
        <span>Subscribe via UPI</span>
      </button>
    </div>
  );
}
