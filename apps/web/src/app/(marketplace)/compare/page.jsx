// ui-spec: design-system/dormio/pages/compare.md
'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';

function CompareContent() {
  const searchParams = useSearchParams();
  const slugsParam = searchParams.get('slugs') || '';

  const [comparedListings, setComparedListings] = useState([
    {
      id: '1',
      slug: 'stanza-living-hinjawadi',
      title: 'Stanza Living Hinjawadi Grand',
      kind: 'HOSTEL',
      locality: 'Hinjawadi Phase 1',
      city: 'Pune',
      minRent: 8500,
      deposit: 10000,
      noticePeriod: 30,
      gender: 'COED',
      cctv: true,
      food: true,
      curfew: '22:30',
      attachedBath: true,
      ac: true,
      rating: 4.8,
    },
    {
      id: '2',
      slug: 'sai-balaji-boys-pg',
      title: 'Sai Balaji Boys PG',
      kind: 'PG',
      locality: 'Wipro Circle, Hinjawadi',
      city: 'Pune',
      minRent: 7200,
      deposit: 8000,
      noticePeriod: 15,
      gender: 'MALE',
      cctv: true,
      food: false,
      curfew: '23:00',
      attachedBath: false,
      ac: false,
      rating: 4.2,
    },
  ]);

  const handleRemove = (slug) => {
    setComparedListings(comparedListings.filter((l) => l.slug !== slug));
  };

  const lowestRent = Math.min(...comparedListings.map((l) => l.minRent));
  const lowestDeposit = Math.min(...comparedListings.map((l) => l.deposit));

  return (
    <div className="min-h-screen bg-canvas py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Marketplace Decision Helper
            </span>
            <h1 className="text-2xl font-heading font-bold text-foreground">
              Compare Accommodations
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Side-by-side contrast of rent, deposits, safety, and amenities.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/search" className="text-xs font-semibold text-primary hover:underline">
              + Add Another Option
            </Link>
          </div>
        </div>

        {comparedListings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
            <p className="text-sm font-semibold text-foreground">
              No accommodations selected for comparison.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Search hostels & PGs and click "Compare" to line them up here.
            </p>
            <div className="mt-4">
              <Link
                href="/search"
                className="inline-flex items-center justify-center bg-primary hover:opacity-90 text-white font-semibold text-xs py-2.5 px-6 rounded-xl shadow-sm"
              >
                Browse Listings
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                {/* Property Card Row */}
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="py-4 px-6 w-1/4 text-xs font-bold uppercase tracking-wider text-slate-400">
                      Feature
                    </th>
                    {comparedListings.map((item) => (
                      <th key={item.slug} className="py-4 px-6 min-w-[240px]">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-primary font-semibold">
                              {item.kind}
                            </span>
                            <button
                              onClick={() => handleRemove(item.slug)}
                              className="text-xs text-slate-400 hover:text-red-600 font-semibold"
                            >
                              ✕ Remove
                            </button>
                          </div>
                          <Link
                            href={`/listings/${item.slug}`}
                            className="block font-heading font-bold text-sm text-foreground hover:text-primary transition-colors"
                          >
                            {item.title}
                          </Link>
                          <p className="text-xs text-slate-500">
                            {item.locality}, {item.city}
                          </p>
                          <p className="text-sm font-bold text-primary">
                            ₹{item.minRent.toLocaleString('en-IN')}
                            <span className="text-xs font-normal text-slate-500">/mo</span>
                          </p>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>

                {/* Comparison Matrix Rows */}
                <tbody className="divide-y divide-slate-100">
                  {/* Financials */}
                  <tr className="bg-slate-50/50">
                    <td
                      colSpan={comparedListings.length + 1}
                      className="py-2.5 px-6 font-bold text-xs uppercase tracking-wider text-slate-700"
                    >
                      Pricing & Deposits
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-6 font-semibold text-slate-700">Monthly Rent</td>
                    {comparedListings.map((item) => (
                      <td key={item.slug} className="py-3 px-6 font-semibold text-slate-800">
                        ₹{item.minRent.toLocaleString('en-IN')}
                        {item.minRent === lowestRent && (
                          <span className="ml-2 text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                            Lowest Rent
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-6 font-semibold text-slate-700">Security Deposit</td>
                    {comparedListings.map((item) => (
                      <td key={item.slug} className="py-3 px-6 text-slate-700">
                        ₹{item.deposit.toLocaleString('en-IN')}
                        {item.deposit === lowestDeposit && (
                          <span className="ml-2 text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                            Lowest Deposit
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-6 font-semibold text-slate-700">Notice Period</td>
                    {comparedListings.map((item) => (
                      <td key={item.slug} className="py-3 px-6 text-slate-700">
                        {item.noticePeriod} days
                      </td>
                    ))}
                  </tr>

                  {/* Safety & Rules */}
                  <tr className="bg-slate-50/50">
                    <td
                      colSpan={comparedListings.length + 1}
                      className="py-2.5 px-6 font-bold text-xs uppercase tracking-wider text-slate-700"
                    >
                      Safety & House Rules
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-6 font-semibold text-slate-700">Gender Policy</td>
                    {comparedListings.map((item) => (
                      <td key={item.slug} className="py-3 px-6 font-medium text-slate-800">
                        {item.gender === 'COED'
                          ? 'Co-ed Accommodation'
                          : item.gender === 'MALE'
                            ? 'Boys Only'
                            : 'Girls Only'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-6 font-semibold text-slate-700">CCTV Monitored</td>
                    {comparedListings.map((item) => (
                      <td key={item.slug} className="py-3 px-6 text-slate-700">
                        {item.cctv ? '✓ 24/7 Common Area CCTV' : '— No'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-6 font-semibold text-slate-700">Night Curfew</td>
                    {comparedListings.map((item) => (
                      <td key={item.slug} className="py-3 px-6 text-slate-700">
                        {item.curfew ? `Curfew at ${item.curfew}` : 'No strict curfew'}
                      </td>
                    ))}
                  </tr>

                  {/* Facilities */}
                  <tr className="bg-slate-50/50">
                    <td
                      colSpan={comparedListings.length + 1}
                      className="py-2.5 px-6 font-bold text-xs uppercase tracking-wider text-slate-700"
                    >
                      Comfort & Facilities
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-6 font-semibold text-slate-700">Food / Dining</td>
                    {comparedListings.map((item) => (
                      <td key={item.slug} className="py-3 px-6 text-slate-700">
                        {item.food ? '✓ 3 Meals Included' : 'Self-cooking / Paid Mess'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-6 font-semibold text-slate-700">Attached Washroom</td>
                    {comparedListings.map((item) => (
                      <td key={item.slug} className="py-3 px-6 text-slate-700">
                        {item.attachedBath ? '✓ In-Room Bath' : 'Common Washroom'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-6 font-semibold text-slate-700">Air Conditioning</td>
                    {comparedListings.map((item) => (
                      <td key={item.slug} className="py-3 px-6 text-slate-700">
                        {item.ac ? '✓ AC Available' : 'Non-AC / Cooler'}
                      </td>
                    ))}
                  </tr>

                  {/* Action Row */}
                  <tr className="bg-slate-50/80">
                    <td className="py-4 px-6 font-bold text-slate-700">Actions</td>
                    {comparedListings.map((item) => (
                      <td key={item.slug} className="py-4 px-6">
                        <Link
                          href={`/listings/${item.slug}`}
                          className="inline-flex items-center justify-center w-full bg-primary hover:opacity-90 text-white font-semibold text-xs py-2 px-4 rounded-xl shadow-sm"
                        >
                          View & Enquire →
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
          <div className="text-sm text-slate-500">Loading comparison...</div>
        </div>
      }
    >
      <CompareContent />
    </Suspense>
  );
}
