// ui-spec: design-system/dormio/pages/legal-privacy.md
import React from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export const metadata = {
  title: 'Terms of Service | Dormio',
  description:
    'Terms governing hostel, PG, and mess discovery, direct UPI payments, and stays on Dormio.',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-canvas text-foreground flex flex-col">
      <Navbar />

      <div className="bg-card border-b border-border py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wide text-primary">
              Effective Date: December 4, 2026
            </div>
            <h1 className="text-3xl sm:text-4xl font-heading font-bold text-foreground">
              Terms of Service
            </h1>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Clear rules for seekers, hostel/PG residents, mess subscribers, guardians, and
              property operators on Dormio.
            </p>
          </div>
          <Link
            href="/privacy"
            className="min-h-11 px-5 py-2.5 rounded-pill bg-primary hover:bg-secondary text-primary-foreground text-sm font-semibold inline-flex items-center justify-center shrink-0"
          >
            View Privacy &amp; DPDP Rights
          </Link>
        </div>
      </div>

      <main className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 space-y-6 flex-1">
        <section className="bg-card border border-border rounded-lg p-6 sm:p-8 space-y-3">
          <h2 className="text-xl font-heading font-bold text-foreground">
            1. Marketplace Discovery &amp; Owner Responsibility
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Dormio connects students and working professionals with independent hostels, PGs,
            co-living properties, and messes. Property owners and organizations are solely
            responsible for physical habitability, local municipal compliance, FSSAI hygiene where
            applicable, and truthful room pricing.
          </p>
        </section>

        <section className="bg-card border border-border rounded-lg p-6 sm:p-8 space-y-3">
          <h2 className="text-xl font-heading font-bold text-foreground">
            2. Direct-to-Owner UPI Settlement (Zero Platform Custody)
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Dormio is a non-custodial software ledger. Rent, booking token, and mess subscription
            payments settle directly via UPI from the resident’s bank app to the property owner’s
            verified VPA. Invoices become PAID only after staff UTR verification or bank-statement
            reconciliation—never from an uploaded claim alone.
          </p>
        </section>

        <section className="bg-card border border-border rounded-lg p-6 sm:p-8 space-y-3">
          <h2 className="text-xl font-heading font-bold text-foreground">
            3. Verified Reviews &amp; Community Integrity
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Only residents and subscribers with a verified database booking or mess subscription may
            publish ratings. Spam, fake reviews, contact-detail harvesting, and abusive content are
            removed via moderation review.
          </p>
        </section>

        <section className="bg-card border border-border rounded-lg p-6 sm:p-8 space-y-3">
          <h2 className="text-xl font-heading font-bold text-foreground">
            4. Gate Security, Outpasses &amp; Optional CCTV
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Properties enabling gate passes, outpass approvals, or edge-connected CCTV do so for
            resident safety. CCTV access is strictly limited to authorized property staff with audit
            logging; Dormio does not sell or publicly broadcast live camera feeds.
          </p>
        </section>

        <section className="bg-card border border-border rounded-lg p-6 sm:p-8 space-y-3">
          <h2 className="text-xl font-heading font-bold text-foreground">
            5. Grievance Redressal &amp; Contact
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            For data protection requests, billing disputes, or content takedown notices, write to
            the Dormio Grievance &amp; Data Protection Officer listed in our pilot handbook and on
            your property’s verified notice board.
          </p>
        </section>
      </main>

      <Footer />
    </div>
  );
}
