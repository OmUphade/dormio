// ui-spec: design-system/dormio/pages/owner-wizard.md
'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

function OwnerWizardContent() {
  const router = useRouter();

  // Wizard Step (1 to 5)
  const [currentStep, setCurrentStep] = useState(1);

  // Form State
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState('HOSTEL'); // HOSTEL, PG, MESS
  const [locality, setLocality] = useState('');
  const [city, setCity] = useState('Pune');
  const [addressLine, setAddressLine] = useState('');
  const [genderPolicy, setGenderPolicy] = useState('COED');

  // Rooms & Rent
  const [rooms, setRooms] = useState([
    { roomNumber: '101', sharingType: 'DOUBLE', rentMonthly: 8500, deposit: 10000, totalBeds: 2 },
  ]);

  // Amenities & Rules
  const [selectedAmenities, setSelectedAmenities] = useState(['WIFI', 'CCTV', 'ATTACHED_BATH']);
  const [curfewTime, setCurfewTime] = useState('22:00');
  const [hasCurfew, setHasCurfew] = useState(true);

  // Photos & UPI
  const [upiId, setUpiId] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  // Calculated min rent
  const minRent = rooms.reduce(
    (min, r) => (r.rentMonthly < min ? r.rentMonthly : min),
    rooms[0]?.rentMonthly || 0
  );

  const handleAddRoom = () => {
    setRooms([
      ...rooms,
      {
        roomNumber: String(100 + rooms.length + 1),
        sharingType: 'DOUBLE',
        rentMonthly: 8000,
        deposit: 10000,
        totalBeds: 2,
      },
    ]);
  };

  const toggleAmenity = (code) => {
    if (selectedAmenities.includes(code)) {
      setSelectedAmenities(selectedAmenities.filter((a) => a !== code));
    } else {
      setSelectedAmenities([...selectedAmenities, code]);
    }
  };

  const handleSubmit = async () => {
    setError('');
    setLoading(true);

    try {
      // 1. Fetch user's org
      const orgRes = await fetch('/api/v1/orgs/my-orgs');
      const orgData = await orgRes.json();
      const orgId = orgData.organizations?.[0]?.id;

      if (!orgId) {
        throw new Error('Please complete owner onboarding first before creating a listing.');
      }

      // 2. Create property
      const propRes = await fetch('/api/v1/properties', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationId: orgId,
          name: title || 'New Accommodation',
          kind,
          address: {
            line1: addressLine || '123 Main Road',
            locality: locality || 'Hinjawadi',
            city,
            state: 'Maharashtra',
            pincode: '411057',
          },
          location: { latitude: 18.5913, longitude: 73.7389 },
          features: {
            cctv: selectedAmenities.includes('CCTV'),
            mess_link: false,
            visitors: true,
            outpass: true,
            reviews: true,
          },
          upiId: upiId || undefined,
        }),
      });

      const propData = await propRes.json();
      if (!propRes.ok) {
        throw new Error(propData.message || propData.error || 'Failed to create property');
      }

      const propertyId = propData.property.id;

      // 3. Create listing draft
      const listingRes = await fetch(`/api/v1/listings/${propertyId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description: `Prime ${kind} in ${locality || 'the city'} with modern amenities and verified safety standards.`,
          genderPolicy,
          minRentPaise: minRent * 100,
          depositPaise: (rooms[0]?.deposit || 0) * 100,
          noticePeriodDays: 30,
        }),
      });

      const listingData = await listingRes.json();
      const listingId = listingData.listing.id;

      // 4. Add rooms
      for (const r of rooms) {
        await fetch(`/api/v1/inventory/${propertyId}/rooms`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            roomNumber: r.roomNumber,
            sharingType: r.sharingType,
            gender: genderPolicy,
            rentMonthlyPaise: r.rentMonthly * 100,
            depositPaise: r.deposit * 100,
            totalBeds: r.totalBeds,
            availableBeds: r.totalBeds,
          }),
        });
      }

      // 5. Submit for platform review
      await fetch(`/api/v1/listings/${propertyId}/${listingId}/submit-review`, {
        method: 'POST',
      });

      setSubmitted(true);
      setTimeout(() => {
        router.push('/manage/inventory');
      }, 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas">
      {/* Stepper Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="font-heading font-bold text-xl text-foreground">
              Dormio
            </Link>
            <span className="text-slate-300">|</span>
            <span className="text-sm font-semibold text-slate-700">Property Listing Wizard</span>
          </div>
          <div className="text-xs font-semibold text-slate-500">Step {currentStep} of 5</div>
        </div>
        {/* Progress Bar */}
        <div className="w-full bg-slate-100 h-1">
          <div
            className="bg-primary h-1 transition-all duration-300"
            style={{ width: `${(currentStep / 5) * 100}%` }}
          />
        </div>
      </header>

      {/* Main Container: 2-Column on Desktop */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Form Column (65%) */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            {error && (
              <div className="mb-6 p-4 rounded-xl bg-red-50 text-red-700 text-sm font-medium border border-red-200">
                {error}
              </div>
            )}

            {submitted ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                  ✓
                </div>
                <h2 className="text-2xl font-heading font-bold text-foreground">
                  Listing Submitted for Review!
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Our verification team will review your property within 24 hours. Redirecting to
                  your operator inventory...
                </p>
              </div>
            ) : (
              <div>
                {/* Step 1: Basics */}
                {currentStep === 1 && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-heading font-bold text-foreground">
                        1. Property Basics & Location
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Tell seekers the name, type, and area of your facility.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Accommodation Type
                      </label>
                      <div className="grid grid-cols-3 gap-3">
                        {['HOSTEL', 'PG', 'MESS'].map((k) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setKind(k)}
                            className={`py-2 px-3 text-sm font-semibold rounded-xl border text-center transition-all ${
                              kind === k
                                ? 'border-primary bg-orange-50 text-primary'
                                : 'border-slate-200 text-slate-700'
                            }`}
                          >
                            {k}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="title"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Listing Name / Title
                      </label>
                      <Input
                        id="title"
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Stanza Living Hinjawadi Grand"
                        className="w-full"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="city"
                          className="block text-xs font-semibold text-slate-700 mb-1"
                        >
                          City
                        </label>
                        <select
                          id="city"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                        >
                          <option value="Pune">Pune</option>
                          <option value="Bengaluru">Bengaluru</option>
                          <option value="Kota">Kota</option>
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="locality"
                          className="block text-xs font-semibold text-slate-700 mb-1"
                        >
                          Locality / Landmark
                        </label>
                        <Input
                          id="locality"
                          type="text"
                          value={locality}
                          onChange={(e) => setLocality(e.target.value)}
                          placeholder="e.g. Hinjawadi Phase 1"
                          className="w-full"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="addressLine"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Street Address
                      </label>
                      <Input
                        id="addressLine"
                        type="text"
                        value={addressLine}
                        onChange={(e) => setAddressLine(e.target.value)}
                        placeholder="e.g. Plot 42, Near Wipro Circle"
                        className="w-full"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Gender Policy
                      </label>
                      <div className="grid grid-cols-3 gap-3">
                        {['COED', 'MALE', 'FEMALE'].map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setGenderPolicy(g)}
                            className={`py-2 px-3 text-sm font-semibold rounded-xl border text-center transition-all ${
                              genderPolicy === g
                                ? 'border-primary bg-orange-50 text-primary'
                                : 'border-slate-200 text-slate-700'
                            }`}
                          >
                            {g === 'COED' ? 'Co-ed' : g === 'MALE' ? 'Boys Only' : 'Girls Only'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 2: Rooms & Rent */}
                {currentStep === 2 && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-heading font-bold text-foreground">
                        2. Room Types & Pricing
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Define sharing options and monthly rents per bed.
                      </p>
                    </div>

                    {rooms.map((room, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-4"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-700">
                            Room #{room.roomNumber}
                          </span>
                          <span className="text-xs text-slate-500 font-medium">
                            Beds: {room.totalBeds}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">
                              Sharing
                            </label>
                            <select
                              value={room.sharingType}
                              onChange={(e) => {
                                const copy = [...rooms];
                                copy[idx].sharingType = e.target.value;
                                setRooms(copy);
                              }}
                              className="w-full h-9 px-2 rounded-md border border-input bg-white text-xs"
                            >
                              <option value="SINGLE">Single</option>
                              <option value="DOUBLE">Double Sharing</option>
                              <option value="TRIPLE">Triple Sharing</option>
                              <option value="FOUR_PLUS">4+ Sharing</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">
                              Monthly Rent (₹)
                            </label>
                            <Input
                              type="number"
                              value={room.rentMonthly}
                              onChange={(e) => {
                                const copy = [...rooms];
                                copy[idx].rentMonthly = Number(e.target.value);
                                setRooms(copy);
                              }}
                              className="w-full h-9 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1">
                              Deposit (₹)
                            </label>
                            <Input
                              type="number"
                              value={room.deposit}
                              onChange={(e) => {
                                const copy = [...rooms];
                                copy[idx].deposit = Number(e.target.value);
                                setRooms(copy);
                              }}
                              className="w-full h-9 text-xs"
                            />
                          </div>
                        </div>
                      </div>
                    ))}

                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleAddRoom}
                      className="w-full border-dashed border-slate-300 text-slate-600 hover:text-primary py-2 text-xs"
                    >
                      + Add Another Room Type
                    </Button>
                  </div>
                )}

                {/* Step 3: Amenities & Curfew */}
                {currentStep === 3 && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-heading font-bold text-foreground">
                        3. Amenities & Safety Standards
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Highlight key security and comfort provisions.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-2">
                        Available Amenities
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {[
                          { id: 'WIFI', label: 'High-speed Wi-Fi' },
                          { id: 'CCTV', label: 'CCTV Monitored' },
                          { id: 'ATTACHED_BATH', label: 'Attached Washroom' },
                          { id: 'AC', label: 'Air Conditioning' },
                          { id: 'FOOD', label: '3 Meals Included' },
                          { id: 'LAUNDRY', label: 'Laundry Service' },
                          { id: 'BIOMETRIC', label: 'Biometric Gate' },
                          { id: 'STUDY_DESK', label: 'Study Table' },
                          { id: 'POWER_BACKUP', label: 'Power Backup' },
                        ].map((amenity) => (
                          <button
                            key={amenity.id}
                            type="button"
                            onClick={() => toggleAmenity(amenity.id)}
                            className={`p-3 text-left rounded-xl border text-xs font-medium transition-all ${
                              selectedAmenities.includes(amenity.id)
                                ? 'border-primary bg-orange-50 text-primary font-semibold'
                                : 'border-slate-200 text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            {selectedAmenities.includes(amenity.id) ? '✓ ' : '+ '}
                            {amenity.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100">
                      <label className="block text-xs font-semibold text-slate-700 mb-2">
                        Gate Curfew Policy
                      </label>
                      <div className="flex items-center gap-4">
                        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={hasCurfew}
                            onChange={(e) => setHasCurfew(e.target.checked)}
                            className="rounded border-slate-300 text-primary"
                          />
                          Strict Night Curfew Enforced
                        </label>
                        {hasCurfew && (
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-500">Curfew Time:</span>
                            <Input
                              type="time"
                              value={curfewTime}
                              onChange={(e) => setCurfewTime(e.target.value)}
                              className="w-28 h-8 text-xs"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 4: Photos & UPI */}
                {currentStep === 4 && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-heading font-bold text-foreground">
                        4. Photos & Direct UPI ID
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Add cover media and verify your rent receiving UPI ID.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="photoUrl"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Cover Image URL
                      </label>
                      <Input
                        id="photoUrl"
                        type="url"
                        value={photoUrl}
                        onChange={(e) => setPhotoUrl(e.target.value)}
                        placeholder="https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80"
                        className="w-full text-xs"
                      />
                      <p className="text-xs text-slate-500 mt-1">
                        Paste an image link or leave blank to use the verified demo cover.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="upiId"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Your Direct Rent UPI ID
                      </label>
                      <Input
                        id="upiId"
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="e.g. rajeshsthostel@upi"
                        className="w-full font-mono text-xs"
                      />
                      <p className="text-xs text-slate-500 mt-1">
                        Dormio never holds funds. Rent flows 100% directly to this UPI ID.
                      </p>
                    </div>
                  </div>
                )}

                {/* Step 5: Review */}
                {currentStep === 5 && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-heading font-bold text-foreground">
                        5. Review & Submit Listing
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Confirm details before submitting for platform verification.
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                      <div className="flex justify-between py-1 border-b border-slate-200">
                        <span className="text-slate-500">Property Title</span>
                        <span className="font-semibold text-slate-800">
                          {title || 'Untitled Accommodation'}
                        </span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200">
                        <span className="text-slate-500">Location</span>
                        <span className="font-semibold text-slate-800">
                          {locality || 'Hinjawadi'}, {city}
                        </span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200">
                        <span className="text-slate-500">Starting Rent</span>
                        <span className="font-semibold text-slate-800">
                          ₹{minRent.toLocaleString('en-IN')}/month
                        </span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200">
                        <span className="text-slate-500">Gender Policy</span>
                        <span className="font-semibold text-slate-800">{genderPolicy}</span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span className="text-slate-500">Active Amenities</span>
                        <span className="font-semibold text-slate-800">
                          {selectedAmenities.length} selected
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Stepper Navigation Buttons */}
                <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between">
                  {currentStep > 1 ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setCurrentStep(currentStep - 1)}
                      className="text-xs font-semibold px-4 py-2"
                    >
                      ← Back
                    </Button>
                  ) : (
                    <div />
                  )}

                  {currentStep < 5 ? (
                    <Button
                      type="button"
                      onClick={() => setCurrentStep(currentStep + 1)}
                      className="bg-primary hover:opacity-90 text-white text-xs font-semibold px-6 py-2 rounded-xl"
                    >
                      Continue →
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      disabled={loading}
                      onClick={handleSubmit}
                      className="bg-primary hover:opacity-90 text-white text-xs font-semibold px-8 py-2.5 rounded-xl shadow-sm"
                    >
                      {loading ? 'Submitting listing...' : 'Submit for Review ✓'}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Live Mobile Preview (35%) */}
          <div className="lg:col-span-5 hidden lg:block sticky top-24">
            <div className="text-center mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                Live Seeker Preview
              </span>
            </div>

            {/* Smartphone frame */}
            <div className="w-80 mx-auto bg-slate-900 p-3 rounded-3xl shadow-xl border-4 border-slate-800">
              <div className="bg-canvas rounded-2xl overflow-hidden text-left border border-slate-200">
                {/* Simulated photo */}
                <div className="h-40 bg-slate-200 relative overflow-hidden">
                  <img
                    src={
                      photoUrl ||
                      'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80'
                    }
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2 left-2 bg-primary text-white text-xs font-bold px-2 py-0.5 rounded-md shadow-sm">
                    {kind}
                  </span>
                  <span className="absolute top-2 right-2 bg-white/95 text-slate-800 text-xs font-bold px-2 py-0.5 rounded-md shadow-sm">
                    {genderPolicy}
                  </span>
                </div>

                {/* Card content */}
                <div className="p-4 space-y-2">
                  <h3 className="font-heading font-bold text-sm text-foreground truncate">
                    {title || 'Untitled Accommodation'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    📍 {locality || 'Area name'}, {city}
                  </p>

                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    {selectedAmenities.slice(0, 3).map((a) => (
                      <span
                        key={a}
                        className="bg-orange-50 text-primary text-xs font-medium px-2 py-0.5 rounded-full border border-orange-100"
                      >
                        {a}
                      </span>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-xs text-slate-400">From</span>
                      <p className="text-sm font-bold text-primary">
                        ₹{minRent.toLocaleString('en-IN')}
                        <span className="text-xs font-normal text-slate-500">/mo</span>
                      </p>
                    </div>
                    <span className="text-xs font-semibold px-2 py-1 bg-emerald-50 text-emerald-700 rounded-md">
                      Beds Available
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function OwnerWizardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
          <div className="text-sm text-slate-500">Loading listing wizard...</div>
        </div>
      }
    >
      <OwnerWizardContent />
    </Suspense>
  );
}
