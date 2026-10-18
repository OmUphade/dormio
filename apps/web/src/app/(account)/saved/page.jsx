// ui-spec: design-system/dormio/pages/saved.md
'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import {
  Heart,
  Trash,
  ArrowsClockwise,
  MapPin,
  Star,
  ShieldCheck,
  CalendarCheck,
  ChatCircleText,
  ShareNetwork,
  Scales,
} from '@phosphor-icons/react';

const INITIAL_SAVED = [
  {
    id: 's-1',
    slug: 'stanza-living-hinjawadi',
    title: 'Stanza Living Hinjawadi Grand',
    kind: 'HOSTEL',
    gender: 'COED',
    locality: 'Hinjawadi Phase 1',
    city: 'Pune',
    rent: 8500,
    deposit: 10000,
    rating: 4.8,
    reviewsCount: 34,
    isVerified: true,
    availableBeds: 2,
    image:
      'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=600&q=80',
    savedAt: '2 days ago',
  },
  {
    id: 's-2',
    slug: 'sai-balaji-boys-pg',
    title: 'Sai Balaji Boys PG',
    kind: 'PG',
    gender: 'MALE',
    locality: 'Wipro Circle, Hinjawadi',
    city: 'Pune',
    rent: 7200,
    deposit: 8000,
    rating: 4.2,
    reviewsCount: 19,
    isVerified: true,
    availableBeds: 1,
    image:
      'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=600&q=80',
    savedAt: 'Yesterday',
  },
  {
    id: 's-3',
    slug: 'annapurna-executive-mess',
    title: 'Annapurna Executive Mess',
    kind: 'MESS',
    gender: 'UNISEX',
    locality: 'Near Infosys Gate 2',
    city: 'Pune',
    rent: 3200,
    deposit: 500,
    rating: 4.6,
    reviewsCount: 52,
    isVerified: true,
    availableBeds: 15,
    image:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
    savedAt: '3 hours ago',
  },
];

export default function SavedListingsPage() {
  const [savedListings, setSavedListings] = useState(INITIAL_SAVED);
  const [selectedSlugs, setSelectedSlugs] = useState([]);
  const [toastMessage, setToastMessage] = useState('');

  const toggleSelect = (slug) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const handleRemove = (id, title) => {
    setSavedListings((prev) => prev.filter((item) => item.id !== id));
    setSelectedSlugs((prev) => prev.filter((s) => s !== id));
    setToastMessage(`Removed "${title}" from your shortlist`);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setToastMessage('Shortlist link copied to clipboard!');
      setTimeout(() => setToastMessage(''), 3500);
    }
  };

  const compareUrl = `/compare?slugs=${selectedSlugs.length > 0 ? selectedSlugs.join(',') : savedListings.map((l) => l.slug).join(',')}`;

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Toast alert */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 bg-card border border-primary text-foreground text-sm px-4 py-3 rounded-lg shadow-lg flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Header Breadcrumbs & Title */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-border">
          <div>
            <div className="text-xs text-muted-foreground uppercase tracking-wide font-medium mb-1">
              Account · Bookmarks
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Saved Accommodations</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {savedListings.length} {savedListings.length === 1 ? 'place' : 'places'} shortlisted ·
              Live availability & quick enquiry
            </p>
          </div>

          <div className="flex items-center gap-3">
            {savedListings.length > 1 && (
              <Link href={compareUrl}>
                <Button
                  variant="outline"
                  className="flex items-center gap-2 text-sm border-border hover:border-primary"
                >
                  <Scales weight="bold" className="w-4 h-4 text-primary" />
                  <span>
                    Compare {selectedSlugs.length > 0 ? `(${selectedSlugs.length})` : 'All'}
                  </span>
                </Button>
              </Link>
            )}
            {savedListings.length > 0 && (
              <Button
                variant="ghost"
                onClick={handleShare}
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
              >
                <ShareNetwork weight="bold" className="w-4 h-4" />
                <span>Share</span>
              </Button>
            )}
          </div>
        </div>

        {/* Empty State */}
        {savedListings.length === 0 ? (
          <div className="text-center py-20 px-4 bg-card rounded-xl border border-border mt-8">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4 text-primary">
              <Heart weight="duotone" className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-foreground mb-2">Your shortlist is empty</h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
              Bookmark verified hostels, PGs, and messes while browsing to monitor live bed
              availability and compare rates.
            </p>
            <Link href="/search">
              <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-6 py-2.5">
                Explore Accommodations
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
            {savedListings.map((listing) => {
              const isSelected = selectedSlugs.includes(listing.slug);
              return (
                <article
                  key={listing.id}
                  className={`bg-card rounded-xl border transition-all overflow-hidden shadow-sm flex flex-col ${
                    isSelected
                      ? 'border-primary ring-2 ring-primary/20'
                      : 'border-border hover:border-primary/50'
                  }`}
                >
                  {/* Image container */}
                  <div className="relative h-48 w-full bg-muted overflow-hidden">
                    <Image
                      src={listing.image}
                      alt={listing.title}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      unoptimized
                      className="object-cover"
                    />

                    {/* Top badging */}
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-10">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary text-primary-foreground shadow-sm">
                        {listing.kind === 'MESS' ? 'Daily Mess' : listing.gender}
                      </span>
                      {listing.isVerified && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-card text-foreground border border-border shadow-sm flex items-center gap-1">
                          <ShieldCheck weight="fill" className="w-3.5 h-3.5 text-secondary" />
                          <span>Verified</span>
                        </span>
                      )}
                    </div>

                    {/* Remove button */}
                    <button
                      type="button"
                      onClick={() => handleRemove(listing.id, listing.title)}
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-card/90 hover:bg-card text-muted-foreground hover:text-destructive flex items-center justify-center shadow-sm transition-colors z-10"
                      title="Remove from saved"
                      aria-label="Remove from saved"
                    >
                      <Trash weight="bold" className="w-4 h-4" />
                    </button>

                    {/* Live availability badge overlay */}
                    <div className="absolute bottom-3 left-3 z-10">
                      <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-card border border-border text-foreground shadow-sm flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
                        <span>
                          {listing.availableBeds} {listing.availableBeds === 1 ? 'bed' : 'beds'}{' '}
                          open
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Body content */}
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <Link href={`/${listing.kind.toLowerCase()}/${listing.slug}`}>
                        <h2 className="font-semibold text-lg text-foreground hover:text-primary transition-colors line-clamp-1">
                          {listing.title}
                        </h2>
                      </Link>
                      <div className="flex items-center gap-1 text-xs font-bold text-foreground shrink-0 bg-muted px-2 py-0.5 rounded">
                        <Star weight="fill" className="w-3.5 h-3.5 text-accent" />
                        <span>{listing.rating}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 text-xs text-muted-foreground mb-4">
                      <MapPin weight="fill" className="w-3.5 h-3.5 shrink-0" />
                      <span className="line-clamp-1">
                        {listing.locality}, {listing.city}
                      </span>
                    </div>

                    {/* Pricing */}
                    <div className="mt-auto pt-4 border-t border-border flex items-baseline justify-between mb-4">
                      <div>
                        <div className="text-xs text-muted-foreground">Starting from</div>
                        <div className="text-xl font-bold text-foreground">
                          ₹{listing.rent.toLocaleString('en-IN')}
                          <span className="text-xs font-normal text-muted-foreground">/mo</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-muted-foreground">Deposit</div>
                        <div className="text-sm font-medium text-foreground">
                          ₹{listing.deposit.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>

                    {/* Actions tray */}
                    <div className="grid grid-cols-2 gap-2 pt-2">
                      <Link href={`/${listing.kind.toLowerCase()}/${listing.slug}`}>
                        <Button
                          variant="outline"
                          className="w-full text-xs font-semibold border-border hover:border-primary"
                        >
                          View Details
                        </Button>
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleSelect(listing.slug)}
                        className={`text-xs font-semibold py-2 px-3 rounded-lg border transition-colors flex items-center justify-center gap-1.5 ${
                          isSelected
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-card text-foreground border-border hover:border-primary'
                        }`}
                      >
                        <Scales weight="bold" className="w-3.5 h-3.5" />
                        <span>{isSelected ? 'Selected' : 'Select'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
