// ui-spec: design-system/dormio/pages/search.md
import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';

export async function generateMetadata({ params }) {
  const city = (params?.city || 'Pune').replace(/-/g, ' ');
  const locality = (params?.locality || 'Hinjawadi').replace(/-/g, ' ');
  const capitalizedCity = city.charAt(0).toUpperCase() + city.slice(1);
  const capitalizedLocality = locality.charAt(0).toUpperCase() + locality.slice(1);

  return {
    title: `Best PGs & Hostels in ${capitalizedLocality}, ${capitalizedCity} | Verified Stays from ₹6,000`,
    description: `Browse 40+ verified PGs and student hostels in ${capitalizedLocality}, ${capitalizedCity}. Filter by food, single/double sharing, AC, and zero-brokerage direct owner verification on Dormio.`,
    openGraph: {
      title: `PGs & Hostels in ${capitalizedLocality}, ${capitalizedCity} — Dormio`,
      description: `Explore student and working professional PGs in ${capitalizedLocality}. Direct owner contact, transparent rents, and verified security.`,
      url: `https://dormio.in/pg-in/${params?.city}/${params?.locality}`,
      siteName: 'Dormio Marketplace',
      images: [
        {
          url: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1200&q=80',
          width: 1200,
          height: 630,
          alt: `Hostels in ${capitalizedLocality}`,
        },
      ],
      type: 'website',
    },
  };
}

export default function AreaLandingPage({ params }) {
  const cityRaw = params?.city || 'pune';
  const localityRaw = params?.locality || 'hinjawadi';
  const cityName = cityRaw.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const localityName = localityRaw.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `PGs and Hostels in ${localityName}, ${cityName}`,
    description: `Curated student and professional accommodations in ${localityName}`,
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        item: {
          '@type': 'Accommodation',
          name: `${localityName} Executive Co-living`,
          description: `AC and Non-AC PG rooms with daily mess options near IT hubs in ${localityName}`,
          address: {
            '@type': 'PostalAddress',
            addressLocality: localityName,
            addressRegion: cityName,
            addressCountry: 'IN',
          },
          offers: {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: '7500',
            priceSpecification: {
              '@type': 'UnitPriceSpecification',
              unitText: 'MONTH',
            },
          },
        },
      },
    ],
  };

  const AREA_LISTINGS = [
    {
      id: 'a-1',
      slug: 'stanza-living-hinjawadi',
      title: 'Stanza Living Hinjawadi Grand',
      kind: 'HOSTEL',
      gender: 'Co-ed',
      sharing: 'Single & Double Sharing',
      rent: 8500,
      deposit: 10000,
      rating: 4.8,
      verified: true,
      cctv: true,
      image:
        'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=600&q=80',
      landmark: 'Near Cognizant & Wipro Circle',
    },
    {
      id: 'a-2',
      slug: 'sai-balaji-boys-pg',
      title: 'Sai Balaji Boys PG',
      kind: 'PG',
      gender: 'Boys',
      sharing: 'Double & Triple Sharing',
      rent: 7200,
      deposit: 8000,
      rating: 4.2,
      verified: true,
      cctv: true,
      image:
        'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=600&q=80',
      landmark: 'Phase 1 Quadron Business Park',
    },
  ];

  const RENT_BENCHMARKS = [
    { sharing: 'Single Room (Private)', avg: '₹11,000 - ₹15,000', deposit: '1 Month Rent' },
    { sharing: 'Double Sharing', avg: '₹7,500 - ₹9,500', deposit: '₹8,000 Fixed' },
    { sharing: 'Triple Sharing', avg: '₹5,500 - ₹7,000', deposit: '₹6,000 Fixed' },
  ];

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      {/* Structured JSON-LD Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb Navigation */}
        <nav className="text-xs text-muted-foreground flex items-center gap-2 mb-4">
          <Link href="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link href="/search" className="hover:text-primary transition-colors">
            {cityName}
          </Link>
          <span>/</span>
          <span className="text-foreground font-medium">{localityName}</span>
        </nav>

        {/* Hero Section */}
        <div className="bg-card rounded-2xl border border-border p-6 sm:p-10 mb-8 shadow-sm">
          <div className="max-w-3xl">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary mb-3">
              Area Guide & Verified Stays
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-foreground tracking-tight mb-3">
              Hostels & PGs in {localityName}, {cityName}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mb-6">
              Find verified paying guest accommodations and student hostels in {localityName}.
              Filter by verified CCTV security, food inclusions, attached washrooms, and zero
              brokerage direct owner rentals.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link href={`/search?area=${encodeURIComponent(localityName)}`}>
                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-5">
                  Browse All Stays in {localityName}
                </Button>
              </Link>
              <Link href="/compare">
                <Button variant="outline" className="border-border hover:border-primary">
                  Compare Top Stays
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Local Area Insights & Rent Benchmarks */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <div className="md:col-span-2 bg-card rounded-xl border border-border p-6 shadow-sm">
            <h2 className="text-lg font-bold text-foreground mb-4">
              Average Rent by Room Type in {localityName}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-muted-foreground text-xs uppercase">
                    <th className="pb-3 font-semibold">Room Configuration</th>
                    <th className="pb-3 font-semibold">Monthly Rent Range</th>
                    <th className="pb-3 font-semibold">Typical Security Deposit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {RENT_BENCHMARKS.map((row) => (
                    <tr key={row.sharing} className="hover:bg-muted/50 transition-colors">
                      <td className="py-3 font-medium text-foreground">{row.sharing}</td>
                      <td className="py-3 font-semibold text-primary">{row.avg}</td>
                      <td className="py-3 text-muted-foreground">{row.deposit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-card rounded-xl border border-border p-6 shadow-sm flex flex-col justify-between">
            <div>
              <h2 className="text-lg font-bold text-foreground mb-2">Key Connectivity Hubs</h2>
              <p className="text-xs text-muted-foreground mb-4">
                Top employment centers and institutions within 10-15 mins commute:
              </p>
              <ul className="space-y-2 text-xs font-medium text-foreground">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  <span>Phase 1 IT Parks (Wipro, Infosys, Cognizant)</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  <span>Quadron Business Park & Rajiv Gandhi Infotech</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  <span>Metro & Express Highway Interchanges</span>
                </li>
              </ul>
            </div>
            <div className="pt-4 border-t border-border mt-4">
              <div className="text-xs text-muted-foreground">Are you a property owner?</div>
              <Link
                href="/owner/properties/new"
                className="text-xs font-bold text-primary hover:underline"
              >
                List your hostel in {localityName} →
              </Link>
            </div>
          </div>
        </div>

        {/* Featured Listings in Area */}
        <section className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-foreground">
                Featured Stays in {localityName}
              </h2>
              <p className="text-xs text-muted-foreground">Available for immediate move-in</p>
            </div>
            <Link
              href={`/search?area=${encodeURIComponent(localityName)}`}
              className="text-xs font-semibold text-primary hover:underline"
            >
              View all results →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {AREA_LISTINGS.map((listing) => (
              <div
                key={listing.id}
                className="bg-card rounded-xl border border-border overflow-hidden shadow-sm flex flex-col hover:border-primary/60 transition-all"
              >
                <div className="relative h-44 w-full bg-muted">
                  <Image
                    src={listing.image}
                    alt={listing.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 400px"
                    unoptimized
                    className="object-cover"
                  />
                  <span className="absolute top-3 left-3 px-2 py-0.5 rounded-full text-xs font-bold bg-primary text-primary-foreground shadow-sm">
                    {listing.gender}
                  </span>
                  {listing.verified && (
                    <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full text-xs font-bold bg-card text-foreground border border-border shadow-sm">
                      Verified
                    </span>
                  )}
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-semibold text-base text-foreground mb-1">
                      {listing.title}
                    </h3>
                    <div className="text-xs text-muted-foreground mb-3">{listing.landmark}</div>
                    <div className="text-xs font-medium text-foreground bg-muted px-2.5 py-1 rounded inline-block mb-3">
                      {listing.sharing}
                    </div>
                  </div>
                  <div className="pt-3 border-t border-border flex items-center justify-between">
                    <div>
                      <div className="text-xs text-muted-foreground">Starting from</div>
                      <div className="text-base font-bold text-foreground">
                        ₹{listing.rent.toLocaleString('en-IN')}
                        <span className="text-xs font-normal text-muted-foreground">/mo</span>
                      </div>
                    </div>
                    <Link href={`/${listing.kind.toLowerCase()}/${listing.slug}`}>
                      <Button
                        size="sm"
                        className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold"
                      >
                        View Details
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
