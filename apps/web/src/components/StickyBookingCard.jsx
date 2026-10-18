'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  QrCode,
  CalendarCheck,
  CheckCircle,
  CurrencyInr,
  User,
  PhoneCall,
  ChatCircleDots,
  LockKey,
  X,
} from '@phosphor-icons/react';

export default function StickyBookingCard({
  selectedRoom,
  ownerName = 'Mr. Rajesh Kulkarni',
  ownerPhone = '+91 98234 56789',
  ownerResponseTime = 'Usually responds in 15 mins',
  onBook,
  onScheduleVisit,
}) {
  const [moveInDate, setMoveInDate] = useState('2026-11-01');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showEnquiryModal, setShowEnquiryModal] = useState(false);
  const [showVisitModal, setShowVisitModal] = useState(false);
  const [visitTimeSlot, setVisitTimeSlot] = useState('11:00 AM - 01:00 PM');
  const [enquiryNotes, setEnquiryNotes] = useState('');
  const [enquirySuccess, setEnquirySuccess] = useState(false);
  const [visitSuccess, setVisitSuccess] = useState(false);

  const rent = selectedRoom?.rent || 7500;
  const deposit = selectedRoom?.deposit || 15000;
  const roomName = selectedRoom?.name || 'Double Sharing AC';

  const handleRevealContact = () => {
    if (!isLoggedIn) {
      setShowLoginModal(true);
    }
  };

  const handleSimulateLogin = () => {
    setIsLoggedIn(true);
    setShowLoginModal(false);
  };

  const handleSubmitEnquiry = (e) => {
    e.preventDefault();
    if (onBook) {
      onBook(selectedRoom, moveInDate, enquiryNotes);
    }
    setEnquirySuccess(true);
    setTimeout(() => {
      setEnquirySuccess(false);
      setShowEnquiryModal(false);
    }, 2500);
  };

  const handleSubmitVisit = (e) => {
    e.preventDefault();
    if (onScheduleVisit) {
      onScheduleVisit(moveInDate, visitTimeSlot);
    }
    setVisitSuccess(true);
    setTimeout(() => {
      setVisitSuccess(false);
      setShowVisitModal(false);
    }, 2500);
  };

  return (
    <>
      {/* Desktop & Tablet Sticky Panel */}
      <aside
        aria-label="Booking and reservation card"
        className="hidden md:block bg-card rounded-xl border border-border p-6 shadow-md space-y-5 sticky top-24"
      >
        {/* Pricing Header */}
        <div className="pb-4 border-b border-border">
          <div className="text-xs text-muted-foreground font-medium mb-1">Selected Room Rent</div>
          <div className="flex items-baseline gap-1">
            <span className="font-heading font-bold text-3xl text-primary">
              ₹{rent.toLocaleString('en-IN')}
            </span>
            <span className="text-sm text-muted-foreground">/month</span>
          </div>
          <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
            <span className="font-semibold text-foreground">{roomName}</span>
            <span>· Deposit: ₹{deposit.toLocaleString('en-IN')}</span>
          </div>
        </div>

        {/* Move-in Date Picker */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground flex items-center gap-1">
            <CalendarCheck size={14} className="text-primary" />
            <span>Target Move-in Date</span>
          </label>
          <input
            type="date"
            value={moveInDate}
            onChange={(e) => setMoveInDate(e.target.value)}
            className="w-full bg-canvas border border-border rounded-md px-3 py-2 text-xs font-medium text-foreground focus:outline-none focus:border-primary"
          />
        </div>

        {/* Cost Summary Box */}
        <div className="p-3.5 rounded-md bg-canvas border border-border space-y-2 text-xs">
          <div className="flex justify-between text-muted-foreground">
            <span>First Month Rent</span>
            <span className="font-semibold text-foreground">₹{rent.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Refundable Security Deposit</span>
            <span className="font-semibold text-foreground">
              ₹{deposit.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex justify-between text-secondary font-semibold pt-1 border-t border-border">
            <span>Dormio Brokerage Fee</span>
            <span>₹0 (Zero Brokerage)</span>
          </div>
        </div>

        {/* Contact Reveal / Enquiry Action Section */}
        {isLoggedIn ? (
          <div className="p-4 rounded-lg bg-primary/5 border border-primary/20 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-foreground">Direct Owner Contact:</span>
              <span className="text-secondary font-semibold text-xs flex items-center gap-1">
                <CheckCircle weight="fill" size={13} />
                Revealed
              </span>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={`tel:${ownerPhone}`}
                className="flex-1 py-2 px-3 rounded-lg border border-border bg-card text-foreground font-semibold text-xs flex items-center justify-center gap-1.5 hover:border-primary transition-colors"
              >
                <PhoneCall size={14} className="text-primary" weight="bold" />
                <span>{ownerPhone}</span>
              </a>
              <a
                href={`https://wa.me/${ownerPhone.replace(/[^0-9]/g, '')}?text=Hi,%20I%20am%20interested%20in%20${encodeURIComponent(
                  roomName
                )}%20on%20Dormio.`}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2 px-3 rounded-lg bg-secondary text-secondary-foreground font-semibold text-xs flex items-center justify-center gap-1.5 hover:bg-secondary/90 transition-colors shadow-sm"
              >
                <ChatCircleDots size={14} weight="bold" />
                <span>WhatsApp</span>
              </a>
            </div>
            <button
              type="button"
              onClick={() => setShowEnquiryModal(true)}
              className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90 transition-colors shadow-sm"
            >
              Send Detailed Enquiry
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <button
              type="button"
              onClick={handleRevealContact}
              className="w-full py-3 rounded-lg bg-primary text-primary-foreground font-bold text-sm hover:bg-primary/90 transition-colors shadow-md flex items-center justify-center gap-2"
            >
              <LockKey size={16} weight="bold" />
              <span>Login to Reveal Contact & WhatsApp</span>
            </button>
            <p className="text-xs text-center text-muted-foreground">
              Direct phone & WhatsApp numbers protected from spam bots.
            </p>
          </div>
        )}

        {/* Schedule Visit Button */}
        <div>
          <button
            type="button"
            onClick={() => {
              if (!isLoggedIn) {
                setShowLoginModal(true);
              } else {
                setShowVisitModal(true);
              }
            }}
            className="w-full py-2.5 rounded-lg bg-card border border-border text-foreground font-semibold text-xs hover:border-primary transition-colors flex items-center justify-center gap-1.5"
          >
            <CalendarCheck size={15} className="text-primary" weight="bold" />
            <span>Schedule Free Property Visit</span>
          </button>
        </div>

        {/* Owner Info & Response Tag */}
        <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-primary font-bold">
              <User size={15} weight="bold" />
            </div>
            <div>
              <div className="font-semibold text-foreground">{ownerName}</div>
              <div className="text-muted-foreground text-xs">{ownerResponseTime}</div>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-muted text-secondary text-xs font-semibold flex items-center gap-1">
            <ShieldCheck size={12} weight="fill" />
            KYC Verified
          </span>
        </div>
      </aside>

      {/* Mobile Floating Action Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-card border-t border-border p-3 shadow-2xl">
        <div className="max-w-md mx-auto flex items-center justify-between gap-3">
          <div>
            <div className="text-xs text-muted-foreground">Monthly Rent</div>
            <div className="font-heading font-bold text-lg text-primary">
              ₹{rent.toLocaleString('en-IN')}
              <span className="text-xs text-muted-foreground font-normal">/mo</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!isLoggedIn) setShowLoginModal(true);
                else setShowVisitModal(true);
              }}
              className="px-3 py-2 rounded-lg bg-canvas border border-border text-foreground font-semibold text-xs"
            >
              Visit
            </button>
            <button
              type="button"
              onClick={() => {
                if (!isLoggedIn) setShowLoginModal(true);
                else setShowEnquiryModal(true);
              }}
              className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-bold text-xs shadow-md"
            >
              {isLoggedIn ? 'Enquire' : 'Reveal Contact'}
            </button>
          </div>
        </div>
      </div>

      {/* Login Prompt Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 bg-foreground/40 flex items-center justify-center p-4">
          <div className="bg-card rounded-2xl border border-border max-w-sm w-full p-6 shadow-xl relative animate-in fade-in zoom-in-95">
            <button
              type="button"
              onClick={() => setShowLoginModal(false)}
              className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
            >
              <X size={18} weight="bold" />
            </button>
            <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-4">
              <LockKey size={24} weight="bold" />
            </div>
            <h3 className="text-lg font-bold text-foreground mb-1">Login to Reveal Contact</h3>
            <p className="text-xs text-muted-foreground leading-relaxed mb-5">
              Connect directly with verified owners, inspect room vacancies, and avoid brokerage
              fees.
            </p>
            <div className="space-y-3">
              <Button
                onClick={handleSimulateLogin}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs py-2.5"
              >
                Continue as Verified Seeker
              </Button>
              <Link href="/login?return_to=listing" className="block text-center">
                <Button
                  variant="outline"
                  className="w-full border-border hover:border-primary text-xs font-semibold py-2.5"
                >
                  Login with Password
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Send Enquiry Modal */}
      {showEnquiryModal && (
        <div className="fixed inset-0 z-50 bg-foreground/40 flex items-center justify-center p-4">
          <div className="bg-card rounded-2xl border border-border max-w-md w-full p-6 shadow-xl relative animate-in fade-in">
            <button
              type="button"
              onClick={() => setShowEnquiryModal(false)}
              className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
            >
              <X size={18} weight="bold" />
            </button>
            <h3 className="text-lg font-bold text-foreground mb-1">Enquire with Property Owner</h3>
            <p className="text-xs text-muted-foreground mb-4">
              Your contact details will be shared with {ownerName} for direct follow-up.
            </p>

            {enquirySuccess ? (
              <div className="py-8 text-center">
                <CheckCircle size={40} className="text-secondary mx-auto mb-2" weight="fill" />
                <h4 className="text-sm font-bold text-foreground">Enquiry Sent Successfully!</h4>
                <p className="text-xs text-muted-foreground mt-1">
                  The property manager has received your interest and will respond shortly.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitEnquiry} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">
                    Room Interest
                  </label>
                  <input
                    type="text"
                    disabled
                    value={`${roomName} (₹${rent}/mo)`}
                    className="w-full bg-muted border border-border rounded-lg px-3 py-2 text-xs font-medium text-foreground"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">
                    Target Move-in Date
                  </label>
                  <input
                    type="date"
                    required
                    value={moveInDate}
                    onChange={(e) => setMoveInDate(e.target.value)}
                    className="w-full bg-canvas border border-border rounded-lg px-3 py-2 text-xs font-medium text-foreground focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">
                    Message / Special Requests
                  </label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Inquiring for college semester move-in. Need information on Wi-Fi speed and parking."
                    value={enquiryNotes}
                    onChange={(e) => setEnquiryNotes(e.target.value)}
                    className="w-full bg-canvas border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary resize-none"
                  />
                </div>
                <div className="flex gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowEnquiryModal(false)}
                    className="flex-1 text-xs border-border"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs"
                  >
                    Submit Enquiry
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Schedule Visit Modal */}
      {showVisitModal && (
        <div className="fixed inset-0 z-50 bg-foreground/40 flex items-center justify-center p-4">
          <div className="bg-card rounded-2xl border border-border max-w-md w-full p-6 shadow-xl relative animate-in fade-in">
            <button
              type="button"
              onClick={() => setShowVisitModal(false)}
              className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
            >
              <X size={18} weight="bold" />
            </button>
            <h3 className="text-lg font-bold text-foreground mb-1">Schedule a Physical Visit</h3>
            <p className="text-xs text-muted-foreground mb-4">
              Choose your preferred date and time to inspect rooms and meet the warden.
            </p>

            {visitSuccess ? (
              <div className="py-8 text-center">
                <CheckCircle size={40} className="text-secondary mx-auto mb-2" weight="fill" />
                <h4 className="text-sm font-bold text-foreground">Visit Request Scheduled!</h4>
                <p className="text-xs text-muted-foreground mt-1">
                  Confirmation sent to owner. You can walk in at the selected slot.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitVisit} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">
                    Visit Date
                  </label>
                  <input
                    type="date"
                    required
                    value={moveInDate}
                    onChange={(e) => setMoveInDate(e.target.value)}
                    className="w-full bg-canvas border border-border rounded-lg px-3 py-2 text-xs font-medium text-foreground focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">
                    Preferred Time Slot
                  </label>
                  <select
                    value={visitTimeSlot}
                    onChange={(e) => setVisitTimeSlot(e.target.value)}
                    className="w-full bg-canvas border border-border rounded-lg px-3 py-2 text-xs font-medium text-foreground focus:outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="10:00 AM - 12:00 PM">Morning (10:00 AM - 12:00 PM)</option>
                    <option value="12:00 PM - 02:00 PM">Afternoon (12:00 PM - 02:00 PM)</option>
                    <option value="02:00 PM - 05:00 PM">
                      Late Afternoon (02:00 PM - 05:00 PM)
                    </option>
                    <option value="05:00 PM - 07:30 PM">Evening (05:00 PM - 07:30 PM)</option>
                  </select>
                </div>
                <div className="p-3 bg-muted rounded-lg text-xs text-muted-foreground">
                  No advance booking fee or token required to visit.
                </div>
                <div className="flex gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowVisitModal(false)}
                    className="flex-1 text-xs border-border"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 bg-secondary hover:bg-secondary/90 text-secondary-foreground font-semibold text-xs"
                  >
                    Confirm Visit Slot
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
