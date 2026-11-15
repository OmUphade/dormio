'use client';

import React, { useState } from 'react';
import {
  QrCode,
  Copy,
  Check,
  Clock,
  UserPlus,
  ForkKnife,
  CheckCircle,
  WarningCircle,
  ShareNetwork,
} from '@phosphor-icons/react';

export default function MealCouponCard({ coupon, onRedeem }) {
  const [copied, setCopied] = useState(false);

  const isExpired =
    coupon.status === 'EXPIRED' || (coupon.expiresAt && new Date(coupon.expiresAt) < new Date());
  const isRedeemed = coupon.status === 'REDEEMED';
  const isActive = coupon.status === 'ACTIVE' && !isExpired;

  const handleCopyCode = () => {
    if (coupon.tokenCode) {
      navigator.clipboard?.writeText(coupon.tokenCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className={`p-5 rounded-2xl border transition-all shadow-sm flex flex-col justify-between ${
        isActive
          ? 'bg-card border-border hover:border-primary'
          : 'bg-muted border-border opacity-75'
      }`}
    >
      <div>
        {/* Top Header Badge Row */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
          <div className="flex items-center gap-1.5">
            <span
              className={`px-2.5 py-0.5 rounded-pill text-xs font-bold ${
                coupon.isGuest
                  ? 'bg-secondary text-primary-foreground'
                  : 'bg-primary text-primary-foreground'
              }`}
            >
              {coupon.isGuest ? 'Guest Pass' : 'Resident Token'}
            </span>
            <span className="px-2 py-0.5 rounded-pill bg-canvas border border-border text-xs font-medium text-foreground">
              {coupon.mealType || 'ANY'}
            </span>
          </div>

          <span
            className={`px-2.5 py-0.5 rounded-pill text-xs font-bold ${
              isActive
                ? 'bg-mess text-card'
                : isRedeemed
                  ? 'bg-muted-foreground/20 text-muted-foreground'
                  : 'bg-destructive text-destructive-foreground'
            }`}
          >
            {isActive ? 'Valid' : isRedeemed ? 'Redeemed' : 'Expired'}
          </span>
        </div>

        {/* QR Code Container */}
        <div className="my-4 p-4 bg-canvas rounded-xl border border-border flex flex-col items-center justify-center text-center">
          <div className="w-32 h-32 bg-card p-2 rounded-lg border border-border flex items-center justify-center shadow-inner">
            <QrCode size={105} className="text-foreground" />
          </div>

          {/* Token Code Display */}
          <div className="mt-3 flex items-center gap-2">
            <span className="font-mono font-bold text-sm sm:text-base tracking-wider text-foreground select-all">
              {coupon.tokenCode || 'TOKEN-XXXX-YYYY'}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="p-1 rounded text-muted-foreground hover:text-foreground transition-colors"
              title="Copy code"
            >
              {copied ? <Check size={16} className="text-mess" /> : <Copy size={16} />}
            </button>
          </div>
        </div>

        {/* Expiry Details */}
        <div className="space-y-1 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Clock size={14} className="text-muted-foreground shrink-0" />
            <span>
              Expires:{' '}
              <strong className="text-foreground">
                {coupon.expiresAt
                  ? new Date(coupon.expiresAt).toLocaleTimeString('en-IN', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Within 24 Hours'}
              </strong>
            </span>
          </div>

          {coupon.property?.name && (
            <p className="truncate">
              Valid at:{' '}
              <span className="font-semibold text-foreground">{coupon.property.name}</span>
            </p>
          )}
        </div>
      </div>

      {/* Footer / Actions */}
      <div className="pt-3 border-t border-border mt-4 flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">Show at mess counter to scan</span>

        {onRedeem && isActive && (
          <button
            type="button"
            onClick={() => onRedeem(coupon.tokenCode)}
            className="px-3 py-1.5 rounded-pill bg-mess text-card hover:bg-secondary font-semibold text-xs transition-colors"
          >
            Redeem Now
          </button>
        )}
      </div>
    </div>
  );
}
