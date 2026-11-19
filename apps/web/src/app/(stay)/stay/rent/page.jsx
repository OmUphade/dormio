// ui-spec: design-system/dormio/pages/rent-ledger.md
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import {
  CurrencyInr,
  QrCode,
  CheckCircle,
  Clock,
  WarningCircle,
  DownloadSimple,
  CopySimple,
  ArrowLeft,
  Receipt,
  ShieldCheck,
  CreditCard,
  X,
  Buildings,
} from '@phosphor-icons/react';

export default function RentLedgerPage() {
  const [showQrModal, setShowQrModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [utrInput, setUtrInput] = useState('');
  const [utrError, setUtrError] = useState('');
  const [utrSubmitted, setUtrSubmitted] = useState(false);
  const [copiedVpa, setCopiedVpa] = useState(false);

  // Demo active resident state matching P-04g spec
  const ownerUpi = {
    vpa: 'greenwood.hostel@okhdfcbank',
    payeeName: 'Greenwood Student Living',
    merchantCode: '5499',
  };

  const activeInvoice = {
    id: 'inv-oct-2026',
    invoiceNumber: 'INV-202610-8819',
    billingMonth: 'October 2026',
    dueDate: '05 Oct 2026',
    baseRentPaise: 750000,
    messPaise: 100000,
    totalPaise: 850000,
    status: utrSubmitted ? 'PENDING_VERIFICATION' : 'OVERDUE',
    submittedUtr: utrSubmitted ? utrInput : null,
  };

  const ledgerHistory = [
    {
      id: 'inv-sep-2026',
      invoiceNumber: 'INV-202609-4102',
      period: 'September 2026',
      amountPaise: 850000,
      paymentMethod: 'UPI',
      utr: '428819203941',
      status: 'PAID',
      paidDate: '03 Sep 2026',
      receiptNumber: 'REC-202609-082',
    },
    {
      id: 'inv-aug-2026',
      invoiceNumber: 'INV-202608-2911',
      period: 'August 2026',
      amountPaise: 850000,
      paymentMethod: 'UPI',
      utr: '425910284729',
      status: 'PAID',
      paidDate: '04 Aug 2026',
      receiptNumber: 'REC-202608-119',
    },
    {
      id: 'inv-dep-2026',
      invoiceNumber: 'INV-DEP-202607-001',
      period: 'Security Deposit',
      amountPaise: 1500000,
      paymentMethod: 'UPI',
      utr: '422019485721',
      status: 'PAID',
      paidDate: '28 Jul 2026',
      receiptNumber: 'REC-DEP-001',
    },
  ];

  const upiDeepLink = `upi://pay?pa=${ownerUpi.vpa}&pn=${encodeURIComponent(
    ownerUpi.payeeName
  )}&am=8500.00&cu=INR&tn=${encodeURIComponent('Rent October 2026 ' + activeInvoice.invoiceNumber)}`;

  const handleCopyVpa = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(ownerUpi.vpa);
      setCopiedVpa(true);
      setTimeout(() => setCopiedVpa(false), 2500);
    }
  };

  const handleUtrSubmit = (e) => {
    e.preventDefault();
    const clean = utrInput.trim();
    if (!/^\d{12}$/.test(clean)) {
      setUtrError('UTR must be exactly 12 digits from your UPI transaction receipt');
      return;
    }
    setUtrError('');
    setUtrSubmitted(true);
  };

  const openReceipt = (item) => {
    setActiveReceipt(item);
    setShowReceiptModal(true);
  };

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
                <h1 className="text-2xl font-bold font-heading text-foreground">Rent & Payments</h1>
                <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-primary/10 text-primary border border-primary/20">
                  UPI-Direct (₹0 Fees)
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Greenwood Student Living · Unit B-204 · Bed 1
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-xs text-muted-foreground text-right hidden sm:block">
              <div>Owner Verified VPA</div>
              <span className="font-mono text-foreground font-semibold">{ownerUpi.vpa}</span>
            </div>
            <button
              type="button"
              onClick={handleCopyVpa}
              className="p-2 rounded-xl border border-border bg-card hover:bg-muted text-foreground text-xs flex items-center gap-1.5 transition-colors shadow-sm"
              title="Copy UPI ID"
            >
              <CopySimple className="w-4 h-4 text-primary" />
              <span>{copiedVpa ? 'Copied!' : 'Copy UPI'}</span>
            </button>
          </div>
        </div>

        {/* Financial KPI Strip (1280px / 768px responsive) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-card border border-border space-y-1 shadow-sm">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Current Outstanding</span>
              <CurrencyInr className="w-4 h-4 text-primary" />
            </div>
            <div className="text-2xl font-bold text-foreground font-heading">
              {utrSubmitted ? '₹0' : '₹8,500'}
            </div>
            <div className="text-xs text-muted-foreground">
              {utrSubmitted ? (
                <span className="text-primary font-medium flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> UTR verification pending
                </span>
              ) : (
                <span className="text-destructive font-medium flex items-center gap-1">
                  <WarningCircle className="w-3.5 h-3.5" /> Due since 05 Oct 2026
                </span>
              )}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-card border border-border space-y-1 shadow-sm">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Security Deposit Held</span>
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold text-foreground font-heading">₹15,000</div>
            <div className="text-xs text-muted-foreground">100% refundable upon vacate notice</div>
          </div>

          <div className="p-5 rounded-2xl bg-card border border-border space-y-1 shadow-sm">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Next Invoice Cycle</span>
              <Clock className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="text-2xl font-bold text-foreground font-heading">01 Nov 2026</div>
            <div className="text-xs text-muted-foreground">
              Automated 5-day grace period applied
            </div>
          </div>
        </div>

        {/* 2-Column Split: Active Dues & Payment Panel vs Transaction Ledger */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column (5 cols on lg): Active Bill & Direct UPI Payment Sheet */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <div>
                  <span className="text-xs font-semibold text-primary uppercase tracking-wider">
                    Active Monthly Bill
                  </span>
                  <h2 className="text-lg font-bold text-foreground font-heading">
                    {activeInvoice.billingMonth}
                  </h2>
                </div>
                <div>
                  {utrSubmitted ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-700 border border-amber-500/20">
                      <Clock className="w-3.5 h-3.5" />
                      Verification Pending
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-destructive/10 text-destructive border border-destructive/20">
                      <WarningCircle className="w-3.5 h-3.5" />
                      Overdue
                    </span>
                  )}
                </div>
              </div>

              {/* Itemized Charges */}
              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Room B-204 Monthly Rent</span>
                  <span className="font-semibold text-foreground">₹7,500</span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Linked Mess Meal Plan</span>
                  <span className="font-semibold text-foreground">₹1,000</span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Late Fee (within grace)</span>
                  <span className="text-emerald-600 font-semibold">₹0</span>
                </div>
                <div className="pt-3 border-t border-border flex items-center justify-between text-base font-bold text-foreground">
                  <span>Total Amount Due</span>
                  <span className="text-primary text-xl font-heading">₹8,500</span>
                </div>
              </div>

              {/* UPI Actions */}
              {!utrSubmitted ? (
                <div className="space-y-3 pt-2">
                  <a
                    href={upiDeepLink}
                    className="w-full py-3 px-4 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-opacity shadow-sm"
                  >
                    <CreditCard className="w-5 h-5" />
                    Pay via UPI App (GPay, PhonePe, Paytm)
                  </a>

                  <button
                    type="button"
                    onClick={() => setShowQrModal(true)}
                    className="w-full py-3 px-4 rounded-xl border border-border bg-muted/60 hover:bg-muted text-foreground font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <QrCode className="w-5 h-5 text-primary" />
                    Show Owner QR Code & Payee Details
                  </button>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 space-y-1.5">
                  <div className="font-bold flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-amber-700" />
                    UTR Submitted: {utrInput}
                  </div>
                  <p>
                    Staff verification in progress. Dormio does not hold funds. Your payment will be
                    verified against the owner bank statement within 12 hours.
                  </p>
                </div>
              )}

              {/* UTR Submission Form */}
              <div className="pt-4 border-t border-border space-y-3">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-foreground">Submit UPI Transaction UTR</h3>
                  <p className="text-xs text-muted-foreground">
                    Already paid from your UPI app? Enter the 12-digit Bank Reference Number / UTR.
                  </p>
                </div>

                <form onSubmit={handleUtrSubmit} className="space-y-3">
                  <div>
                    <input
                      type="text"
                      maxLength={12}
                      value={utrInput}
                      onChange={(e) => {
                        setUtrInput(e.target.value.replace(/\D/g, ''));
                        if (utrError) setUtrError('');
                      }}
                      placeholder="e.g. 428819203941"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-input bg-background text-sm font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
                    />
                    {utrError && <p className="text-xs text-destructive mt-1.5">{utrError}</p>}
                  </div>

                  <button
                    type="submit"
                    disabled={utrSubmitted}
                    className="w-full py-2.5 px-4 rounded-xl border border-border bg-card hover:bg-muted text-foreground font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    <CheckCircle className="w-4 h-4 text-primary" />
                    {utrSubmitted
                      ? 'Submitted for Verification'
                      : 'Submit 12-Digit UTR for Staff Review'}
                  </button>
                </form>

                <p className="text-xs text-muted-foreground leading-relaxed">
                  Notice: Dormio never marks payments PAID from resident claims or screenshots
                  alone. Official receipts are issued only upon staff verification or bank-statement
                  match.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column (7 cols on lg): Historical Ledger Table */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-6 shadow-sm">
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <div>
                  <h2 className="text-lg font-bold text-foreground font-heading">
                    Payment & Invoice History
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Append-only ledger of all rents, deposits, and verified receipts
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <ShieldCheck className="w-4 h-4" />
                  Verified Ledger
                </div>
              </div>

              {/* Desktop Table View */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th className="pb-3 font-semibold">Period / Description</th>
                      <th className="pb-3 font-semibold">Amount</th>
                      <th className="pb-3 font-semibold">Method / UTR</th>
                      <th className="pb-3 font-semibold">Status</th>
                      <th className="pb-3 font-semibold text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {/* Active Invoice row if pending */}
                    {utrSubmitted && (
                      <tr className="bg-amber-500/5">
                        <td className="py-3.5 pr-2">
                          <div className="font-bold text-foreground">
                            {activeInvoice.billingMonth}
                          </div>
                          <div className="text-xs font-mono text-muted-foreground">
                            {activeInvoice.invoiceNumber}
                          </div>
                        </td>
                        <td className="py-3.5 font-bold text-foreground">₹8,500</td>
                        <td className="py-3.5">
                          <div>UPI Direct</div>
                          <div className="font-mono text-xs text-muted-foreground">{utrInput}</div>
                        </td>
                        <td className="py-3.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-700 border border-amber-500/20">
                            <Clock className="w-3 h-3" />
                            Pending Review
                          </span>
                        </td>
                        <td className="py-3.5 text-right">
                          <span className="text-xs text-muted-foreground italic">Pending</span>
                        </td>
                      </tr>
                    )}

                    {ledgerHistory.map((item) => (
                      <tr key={item.id} className="hover:bg-muted/40 transition-colors">
                        <td className="py-3.5 pr-2">
                          <div className="font-bold text-foreground">{item.period}</div>
                          <div className="text-xs font-mono text-muted-foreground">
                            {item.invoiceNumber}
                          </div>
                        </td>
                        <td className="py-3.5 font-bold text-foreground">
                          ₹{(item.amountPaise / 100).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5">
                          <div className="font-medium text-foreground">{item.paymentMethod}</div>
                          <div className="font-mono text-xs text-muted-foreground">{item.utr}</div>
                        </td>
                        <td className="py-3.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-700 border border-emerald-500/20">
                            <CheckCircle className="w-3 h-3" />
                            Verified Paid
                          </span>
                        </td>
                        <td className="py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => openReceipt(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-card hover:bg-muted text-xs font-semibold text-foreground transition-colors shadow-sm"
                          >
                            <DownloadSimple className="w-3.5 h-3.5 text-primary" />
                            Receipt
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* UPI QR Payment Modal */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
          <div className="bg-card border border-border rounded-2xl max-w-sm w-full p-6 space-y-6 shadow-xl text-center">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="text-base font-bold text-foreground">Scan Owner UPI QR</h3>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="text-muted-foreground hover:text-foreground p-1"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="w-52 h-52 mx-auto bg-muted border-2 border-primary/40 rounded-2xl flex flex-col items-center justify-center p-3 shadow-inner">
                <QrCode className="w-40 h-40 text-primary" />
                <span className="text-xs font-mono text-muted-foreground">NPCI UPI COMPLIANT</span>
              </div>

              <div className="space-y-1">
                <div className="text-xs text-muted-foreground">Payee Name</div>
                <div className="text-sm font-bold text-foreground">{ownerUpi.payeeName}</div>
                <div className="text-xs font-mono font-semibold text-primary">{ownerUpi.vpa}</div>
              </div>

              <div className="p-3 rounded-xl bg-muted text-xs text-muted-foreground">
                Amount: <strong className="text-foreground">₹8,500.00</strong> · Dormio holds ₹0
                fees
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={handleCopyVpa}
                className="w-full py-2.5 border border-border rounded-xl text-xs font-semibold text-foreground hover:bg-muted transition-colors flex items-center justify-center gap-1.5"
              >
                <CopySimple className="w-4 h-4 text-primary" />
                {copiedVpa ? 'UPI VPA Copied' : 'Copy Payee UPI ID'}
              </button>

              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="w-full py-2.5 bg-primary text-primary-foreground font-semibold text-sm rounded-xl hover:opacity-90 transition-opacity"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Verified Receipt Modal */}
      {showReceiptModal && activeReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
          <div className="bg-card border border-border rounded-2xl max-w-lg w-full p-6 space-y-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-primary" />
                <h3 className="text-base font-bold text-foreground">Official Payment Receipt</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowReceiptModal(false)}
                className="text-muted-foreground hover:text-foreground p-1"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 rounded-xl border border-border bg-muted/30 space-y-4 text-xs">
              <div className="flex justify-between items-start border-b border-border pb-3">
                <div>
                  <div className="font-bold text-sm text-foreground">Greenwood Student Living</div>
                  <div className="text-muted-foreground">Viman Nagar, Pune, Maharashtra</div>
                </div>
                <div className="text-right">
                  <div className="font-mono font-bold text-primary">
                    {activeReceipt.receiptNumber}
                  </div>
                  <div className="text-muted-foreground">{activeReceipt.paidDate}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-muted-foreground">Resident:</span>
                  <div className="font-semibold text-foreground">Resident User (Unit B-204)</div>
                </div>
                <div>
                  <span className="text-muted-foreground">Payment Method:</span>
                  <div className="font-semibold text-foreground">
                    {activeReceipt.paymentMethod} (Direct-to-Owner)
                  </div>
                </div>
                <div>
                  <span className="text-muted-foreground">Transaction UTR:</span>
                  <div className="font-mono text-foreground">{activeReceipt.utr}</div>
                </div>
                <div>
                  <span className="text-muted-foreground">Status:</span>
                  <div className="font-semibold text-emerald-600 flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" /> Staff Verified Paid
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-border flex justify-between items-center text-sm font-bold text-foreground">
                <span>Amount Paid</span>
                <span className="text-primary font-heading text-lg">
                  ₹{(activeReceipt.amountPaise / 100).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowReceiptModal(false)}
                className="py-2.5 px-4 border border-border rounded-xl text-xs font-semibold text-foreground hover:bg-muted transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  alert('Receipt downloaded as PDF');
                  setShowReceiptModal(false);
                }}
                className="py-2.5 px-4 bg-primary text-primary-foreground font-semibold text-xs rounded-xl hover:opacity-90 transition-opacity flex items-center gap-1.5 shadow-sm"
              >
                <DownloadSimple className="w-4 h-4" />
                Download PDF Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
