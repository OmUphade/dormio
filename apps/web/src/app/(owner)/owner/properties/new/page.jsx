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

  // Hostel / PG Specific State (Rooms & Rent)
  const [rooms, setRooms] = useState([
    { roomNumber: '101', sharingType: 'DOUBLE', rentMonthly: 8500, deposit: 10000, totalBeds: 2 },
  ]);
  const [selectedAmenities, setSelectedAmenities] = useState(['WIFI', 'CCTV', 'ATTACHED_BATH']);
  const [curfewTime, setCurfewTime] = useState('22:00');
  const [hasCurfew, setHasCurfew] = useState(true);

  // Mess Specific State
  const [dietaryType, setDietaryType] = useState('VEG_NON_VEG');
  const [selectedCuisines, setSelectedCuisines] = useState([
    'North Indian',
    'South Indian',
    'Maharashtrian',
  ]);
  const [serviceRadiusKm, setServiceRadiusKm] = useState(5);
  const [fssaiNumber, setFssaiNumber] = useState('11521034000123');
  const [hygieneFeatures, setHygieneFeatures] = useState([
    'RO Purified Water',
    'Separate Cooking Vessels',
    'Steam Sanitized Cutlery',
    'Daily Food Quality Audit',
  ]);
  const [timings, setTimings] = useState({
    breakfast: { start: '07:30', end: '09:30' },
    lunch: { start: '12:30', end: '14:30' },
    snacks: { start: '17:00', end: '18:30' },
    dinner: { start: '19:30', end: '22:00' },
  });
  const [messPlansList, setMessPlansList] = useState([
    {
      name: 'Monthly 2-Meal Pass',
      planType: 'MONTHLY',
      mealsIncluded: ['LUNCH', 'DINNER'],
      price: 3200,
      mealCount: 60,
    },
    {
      name: 'Monthly 3-Meal Pass',
      planType: 'MONTHLY',
      mealsIncluded: ['BREAKFAST', 'LUNCH', 'DINNER'],
      price: 4200,
      mealCount: 90,
    },
    {
      name: '10-Meal Flexi Card',
      planType: 'PER_MEAL',
      mealsIncluded: ['LUNCH', 'DINNER'],
      price: 1100,
      mealCount: 10,
    },
    {
      name: '1-Day Trial Meal Pass',
      planType: 'TRIAL',
      mealsIncluded: ['LUNCH'],
      price: 120,
      mealCount: 1,
    },
  ]);
  const [skipRebateAmount, setSkipRebateAmount] = useState(50);
  const [skipCutoffHours, setSkipCutoffHours] = useState(4);
  const [sampleMenuDishes, setSampleMenuDishes] = useState({
    mon: 'Paneer Butter Masala, Dal Tadka, Phulkas, Rice',
    tue: 'Rajma Masala, Jeera Rice, Boondi Raita, Rotis',
    wed: 'Chole Masala, Poori, Peas Pulao, Sweet Kheer',
    thu: 'Palak Paneer, Dal Makhani, Steamed Rice, Chapati',
    fri: 'Veg / Chicken Biryani, Mirchi Salan, Raita',
    sat: 'Kashmiri Dum Aloo, Panchmel Dal, Ghee Rice',
    sun: 'Sunday Grand Feast Thali with Gulab Jamun',
  });

  // Photos & UPI
  const [upiId, setUpiId] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  // Calculated min pricing
  const minRent =
    kind === 'MESS'
      ? messPlansList.reduce(
          (min, p) => (p.price < min ? p.price : min),
          messPlansList[0]?.price || 3200
        )
      : rooms.reduce(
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

  const toggleCuisine = (cuisine) => {
    if (selectedCuisines.includes(cuisine)) {
      setSelectedCuisines(selectedCuisines.filter((c) => c !== cuisine));
    } else {
      setSelectedCuisines([...selectedCuisines, cuisine]);
    }
  };

  const toggleHygiene = (feature) => {
    if (hygieneFeatures.includes(feature)) {
      setHygieneFeatures(hygieneFeatures.filter((h) => h !== feature));
    } else {
      setHygieneFeatures([...hygieneFeatures, feature]);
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
          name: title || (kind === 'MESS' ? 'Annapurna Dining Hall' : 'New Accommodation'),
          kind,
          address: {
            line1: addressLine || '123 Food Street',
            locality: locality || 'Hinjawadi',
            city,
            state: 'Maharashtra',
            pincode: '411057',
          },
          location: { latitude: 18.5913, longitude: 73.7389 },
          features: {
            cctv: kind === 'MESS' ? false : selectedAmenities.includes('CCTV'),
            mess_link: kind === 'MESS',
            visitors: true,
            outpass: kind !== 'MESS',
            reviews: true,
          },
          upiId: upiId || undefined,
        }),
      });

      const propData = await propRes.json();
      if (!propRes.ok) {
        throw new Error(propData.error || 'Failed to create property.');
      }
      const propertyId = propData.property.id;

      // 3. Create listing
      const listingRes = await fetch(`/api/v1/listings/${propertyId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title || (kind === 'MESS' ? 'Annapurna Mess & Tiffin Service' : 'New Listing'),
          description:
            kind === 'MESS'
              ? `Fresh, wholesome ${dietaryType === 'PURE_VEG' ? 'Pure Veg' : 'Veg & Non-Veg'} daily meals in ${locality || 'the area'}. Hygienic home-style food with flexible monthly passes.`
              : `Prime ${kind} in ${locality || 'the city'} with modern amenities and verified safety standards.`,
          genderPolicy: kind === 'MESS' ? 'COED' : genderPolicy,
          minRentPaise: minRent * 100,
          depositPaise: kind === 'MESS' ? 0 : (rooms[0]?.deposit || 0) * 100,
          noticePeriodDays: kind === 'MESS' ? 7 : 30,
        }),
      });

      const listingData = await listingRes.json();
      const listingId = listingData.listing.id;

      if (kind === 'MESS') {
        // Persist Mess Profile & Timings
        await fetch(`/api/v1/mess/profile/${propertyId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cuisineTypes: selectedCuisines,
            dietaryType,
            serviceRadiusKm: Number(serviceRadiusKm),
            timings,
            hygieneRating: 4.8,
            fssaiNumber,
            skipCutoffHours: Number(skipCutoffHours),
            skipRebateAmountPaise: Number(skipRebateAmount) * 100,
            features: {
              separateKitchens: dietaryType === 'VEG_NON_VEG',
              roWater: hygieneFeatures.includes('RO Purified Water'),
              hygieneFeatures,
            },
          }),
        });

        // Persist Mess Plans
        for (const p of messPlansList) {
          await fetch(`/api/v1/mess/${propertyId}/plans`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              propertyId,
              name: p.name,
              planType: p.planType,
              mealsIncluded: p.mealsIncluded,
              mealCount: p.mealCount,
              pricePaise: p.price * 100,
              description: `${p.name} with flexible skip-meal credits.`,
            }),
          });
        }

        // Persist Sample Weekly Menu
        const dayKeys = [
          { day: 'MONDAY', key: 'mon' },
          { day: 'TUESDAY', key: 'tue' },
          { day: 'WEDNESDAY', key: 'wed' },
          { day: 'THURSDAY', key: 'thu' },
          { day: 'FRIDAY', key: 'fri' },
          { day: 'SATURDAY', key: 'sat' },
          { day: 'SUNDAY', key: 'sun' },
        ];
        const menuPayload = dayKeys.map(({ day, key }) => ({
          dayOfWeek: day,
          mealType: 'LUNCH',
          items: [
            {
              name: sampleMenuDishes[key] || 'Chef Special Thali',
              isVeg: true,
              isSpecial: day === 'SUNDAY',
            },
          ],
        }));

        await fetch(`/api/v1/mess/${propertyId}/menu`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            propertyId,
            menus: menuPayload,
          }),
        });
      } else {
        // Add rooms for Hostel / PG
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
      }

      // Submit for platform review
      await fetch(`/api/v1/listings/${propertyId}/${listingId}/submit-review`, {
        method: 'POST',
      });

      setSubmitted(true);
      setTimeout(() => {
        router.push(kind === 'MESS' ? `/messes/${propertyId}` : '/manage/inventory');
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
            <span className="text-sm font-semibold text-slate-700">
              {kind === 'MESS' ? 'Mess & Dining Listing Wizard' : 'Property Listing Wizard'}
            </span>
          </div>
          <div className="text-xs font-semibold text-slate-500">Step {currentStep} of 5</div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-100 h-1">
          <div
            className={`h-1 transition-all duration-300 ${kind === 'MESS' ? 'bg-emerald-600' : 'bg-primary'}`}
            style={{ width: `${(currentStep / 5) * 100}%` }}
          />
        </div>
      </header>

      {/* Main Form + Preview Split */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Form Stepper (65%) */}
          <div className="lg:col-span-7">
            {submitted ? (
              <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-4">
                <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
                  ✓
                </div>
                <h2 className="text-2xl font-heading font-bold text-foreground">
                  Listing Submitted for Review!
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Your {kind.toLowerCase()} listing has been submitted to Dormio platform
                  moderators. We will verify your FSSAI / KYC details within 24 hours.
                </p>
                <div className="text-xs text-slate-400">Redirecting to preview...</div>
              </div>
            ) : (
              <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm">
                {error && (
                  <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-600">
                    {error}
                  </div>
                )}

                {/* Step 1: Basics */}
                {currentStep === 1 && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-heading font-bold text-foreground">
                        1. Basic Information
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Tell us what kind of accommodation or dining service you offer.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Listing Type
                      </label>
                      <div className="grid grid-cols-3 gap-3">
                        {['HOSTEL', 'PG', 'MESS'].map((k) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setKind(k)}
                            className={`py-2 px-3 text-sm font-semibold rounded-xl border text-center transition-all ${
                              kind === k
                                ? k === 'MESS'
                                  ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                                  : 'border-primary bg-orange-50 text-primary'
                                : 'border-slate-200 text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            {k === 'MESS' ? '🍽️ Mess / Food' : k}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="title"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        {kind === 'MESS' ? 'Mess / Dining Facility Name' : 'Listing Name / Title'}
                      </label>
                      <Input
                        id="title"
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder={
                          kind === 'MESS'
                            ? 'e.g. Annapurna Dining & Thali Service'
                            : 'e.g. Stanza Living Hinjawadi Grand'
                        }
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

                    {kind !== 'MESS' && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Resident Gender Policy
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
                    )}
                  </div>
                )}

                {/* Step 2: Rooms & Rent (HOSTEL/PG) OR Culinary & Hygiene (MESS) */}
                {currentStep === 2 && kind !== 'MESS' && (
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

                {/* Step 2 for MESS: Culinary, Dietary Policy, Timings & Hygiene */}
                {currentStep === 2 && kind === 'MESS' && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-heading font-bold text-foreground">
                        2. Culinary, Dietary & Hygiene Standards
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Specify dietary certification, kitchen hygiene, timings, and delivery
                        radius.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-2">
                        Dietary Preference
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setDietaryType('PURE_VEG')}
                          className={`p-3 text-left rounded-xl border text-xs font-medium transition-all ${
                            dietaryType === 'PURE_VEG'
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold'
                              : 'border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                            <span>100% Pure Veg Kitchen</span>
                          </div>
                          <p className="text-xs text-slate-500 font-normal mt-1">
                            No meat, fish or eggs handled.
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDietaryType('VEG_NON_VEG')}
                          className={`p-3 text-left rounded-xl border text-xs font-medium transition-all ${
                            dietaryType === 'VEG_NON_VEG'
                              ? 'border-amber-600 bg-amber-50 text-amber-900 font-semibold'
                              : 'border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-600" />
                            <span>Veg & Non-Veg (Separate Kitchens)</span>
                          </div>
                          <p className="text-xs text-slate-500 font-normal mt-1">
                            Dedicated utensils and cooking areas.
                          </p>
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-2">
                        Cuisine Specialities (Select All That Apply)
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {[
                          'North Indian',
                          'South Indian',
                          'Maharashtrian',
                          'Gujarati / Jain',
                          'Thali Meals',
                          'Chinese',
                          'Healthy Diet / Protein',
                        ].map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => toggleCuisine(c)}
                            className={`px-3 py-1.5 text-xs rounded-full border transition-all ${
                              selectedCuisines.includes(c)
                                ? 'bg-emerald-600 text-white border-emerald-600 font-semibold'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {selectedCuisines.includes(c) ? '✓ ' : '+ '}
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="serviceRadius"
                          className="block text-xs font-semibold text-slate-700 mb-1"
                        >
                          Delivery / Service Radius (km)
                        </label>
                        <Input
                          id="serviceRadius"
                          type="number"
                          value={serviceRadiusKm}
                          onChange={(e) => setServiceRadiusKm(Number(e.target.value))}
                          className="w-full text-xs"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="fssai"
                          className="block text-xs font-semibold text-slate-700 mb-1"
                        >
                          FSSAI Registration Number
                        </label>
                        <Input
                          id="fssai"
                          type="text"
                          value={fssaiNumber}
                          onChange={(e) => setFssaiNumber(e.target.value)}
                          placeholder="e.g. 11521034000123"
                          className="w-full font-mono text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-2">
                        Hygiene & Kitchen Standards
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          'RO Purified Water',
                          'Separate Cooking Vessels',
                          'Steam Sanitized Cutlery',
                          'Daily Food Quality Audit',
                          'Trained Handlers with Hairnets',
                          'Monthly Pest Control',
                        ].map((h) => (
                          <button
                            key={h}
                            type="button"
                            onClick={() => toggleHygiene(h)}
                            className={`p-2.5 text-left rounded-xl border text-xs transition-all ${
                              hygieneFeatures.includes(h)
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold'
                                : 'border-slate-200 text-slate-600 hover:border-slate-300'
                            }`}
                          >
                            {hygieneFeatures.includes(h) ? '✓ ' : '+ '}
                            {h}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-2">
                        Daily Meal Service Timings
                      </label>
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="p-3 border border-slate-200 rounded-xl bg-slate-50">
                          <span className="font-semibold text-slate-700 block mb-1">Breakfast</span>
                          <div className="flex items-center gap-2">
                            <input
                              type="time"
                              value={timings.breakfast.start}
                              onChange={(e) =>
                                setTimings({
                                  ...timings,
                                  breakfast: { ...timings.breakfast, start: e.target.value },
                                })
                              }
                              className="border rounded p-1 text-xs"
                            />
                            <span>to</span>
                            <input
                              type="time"
                              value={timings.breakfast.end}
                              onChange={(e) =>
                                setTimings({
                                  ...timings,
                                  breakfast: { ...timings.breakfast, end: e.target.value },
                                })
                              }
                              className="border rounded p-1 text-xs"
                            />
                          </div>
                        </div>
                        <div className="p-3 border border-slate-200 rounded-xl bg-slate-50">
                          <span className="font-semibold text-slate-700 block mb-1">Lunch</span>
                          <div className="flex items-center gap-2">
                            <input
                              type="time"
                              value={timings.lunch.start}
                              onChange={(e) =>
                                setTimings({
                                  ...timings,
                                  lunch: { ...timings.lunch, start: e.target.value },
                                })
                              }
                              className="border rounded p-1 text-xs"
                            />
                            <span>to</span>
                            <input
                              type="time"
                              value={timings.lunch.end}
                              onChange={(e) =>
                                setTimings({
                                  ...timings,
                                  lunch: { ...timings.lunch, end: e.target.value },
                                })
                              }
                              className="border rounded p-1 text-xs"
                            />
                          </div>
                        </div>
                        <div className="p-3 border border-slate-200 rounded-xl bg-slate-50">
                          <span className="font-semibold text-slate-700 block mb-1">Snacks</span>
                          <div className="flex items-center gap-2">
                            <input
                              type="time"
                              value={timings.snacks.start}
                              onChange={(e) =>
                                setTimings({
                                  ...timings,
                                  snacks: { ...timings.snacks, start: e.target.value },
                                })
                              }
                              className="border rounded p-1 text-xs"
                            />
                            <span>to</span>
                            <input
                              type="time"
                              value={timings.snacks.end}
                              onChange={(e) =>
                                setTimings({
                                  ...timings,
                                  snacks: { ...timings.snacks, end: e.target.value },
                                })
                              }
                              className="border rounded p-1 text-xs"
                            />
                          </div>
                        </div>
                        <div className="p-3 border border-slate-200 rounded-xl bg-slate-50">
                          <span className="font-semibold text-slate-700 block mb-1">Dinner</span>
                          <div className="flex items-center gap-2">
                            <input
                              type="time"
                              value={timings.dinner.start}
                              onChange={(e) =>
                                setTimings({
                                  ...timings,
                                  dinner: { ...timings.dinner, start: e.target.value },
                                })
                              }
                              className="border rounded p-1 text-xs"
                            />
                            <span>to</span>
                            <input
                              type="time"
                              value={timings.dinner.end}
                              onChange={(e) =>
                                setTimings({
                                  ...timings,
                                  dinner: { ...timings.dinner, end: e.target.value },
                                })
                              }
                              className="border rounded p-1 text-xs"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 3: Amenities & Curfew (HOSTEL/PG) OR Plans & Skip Policy (MESS) */}
                {currentStep === 3 && kind !== 'MESS' && (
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

                {/* Step 3 for MESS: Subscription Plans & Skip Meal Policy */}
                {currentStep === 3 && kind === 'MESS' && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-heading font-bold text-foreground">
                        3. Subscription Plans & Pricing
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Configure daily passes, monthly meal packages, and student skip-meal rebate
                        rules.
                      </p>
                    </div>

                    <div className="space-y-3">
                      {messPlansList.map((plan, idx) => (
                        <div
                          key={idx}
                          className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between"
                        >
                          <div>
                            <span className="text-xs font-bold text-slate-800 block">
                              {plan.name}
                            </span>
                            <span className="text-xs text-slate-500">
                              {plan.mealsIncluded.join(' + ')} • {plan.mealCount} meals
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-500">₹</span>
                            <Input
                              type="number"
                              value={plan.price}
                              onChange={(e) => {
                                const copy = [...messPlansList];
                                copy[idx].price = Number(e.target.value);
                                setMessPlansList(copy);
                              }}
                              className="w-24 h-8 text-xs font-bold"
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="p-4 rounded-xl border border-emerald-100 bg-emerald-50/50 space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="text-emerald-700 font-bold text-xs">
                          🛡️ Dormio Skip-Meal Fair Rebate Guarantee
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        Subscribers can skip meals in advance through the Dormio resident app and
                        automatically receive a wallet rebate on their next invoice.
                      </p>
                      <div className="grid grid-cols-2 gap-4 pt-1">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Advance Cutoff Time (Hours)
                          </label>
                          <Input
                            type="number"
                            value={skipCutoffHours}
                            onChange={(e) => setSkipCutoffHours(Number(e.target.value))}
                            className="w-full h-8 text-xs bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Rebate Credit (₹ per skipped meal)
                          </label>
                          <Input
                            type="number"
                            value={skipRebateAmount}
                            onChange={(e) => setSkipRebateAmount(Number(e.target.value))}
                            className="w-full h-8 text-xs bg-white"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 4: Photos & UPI (HOSTEL/PG) OR Sample Menu & Photos (MESS) */}
                {currentStep === 4 && kind !== 'MESS' && (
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

                {/* Step 4 for MESS: Sample Menu & Kitchen Photos */}
                {currentStep === 4 && kind === 'MESS' && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-heading font-bold text-foreground">
                        4. Sample Weekly Menu & Kitchen Media
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Showcase signature dishes and upload spotless dining hall / prep kitchen
                        photos.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="photoUrl"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Dining Hall / Kitchen Cover Photo URL
                      </label>
                      <Input
                        id="photoUrl"
                        type="url"
                        value={photoUrl}
                        onChange={(e) => setPhotoUrl(e.target.value)}
                        placeholder="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80"
                        className="w-full text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-2">
                        Weekly Highlight Dishes (Monday to Sunday)
                      </label>
                      <div className="space-y-2 text-xs">
                        {[
                          { key: 'mon', label: 'Mon' },
                          { key: 'tue', label: 'Tue' },
                          { key: 'wed', label: 'Wed' },
                          { key: 'thu', label: 'Thu' },
                          { key: 'fri', label: 'Fri' },
                          { key: 'sat', label: 'Sat' },
                          { key: 'sun', label: 'Sun (Special)' },
                        ].map((d) => (
                          <div key={d.key} className="flex items-center gap-2">
                            <span className="w-20 font-bold text-slate-700">{d.label}:</span>
                            <Input
                              type="text"
                              value={sampleMenuDishes[d.key]}
                              onChange={(e) =>
                                setSampleMenuDishes({
                                  ...sampleMenuDishes,
                                  [d.key]: e.target.value,
                                })
                              }
                              className="w-full h-8 text-xs"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 5: Review & Direct UPI */}
                {currentStep === 5 && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-heading font-bold text-foreground">
                        5. UPI Details & Final Review
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Verify payment receiving details before submitting for moderation.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="upiId"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        {kind === 'MESS' ? 'Direct Mess Subscription UPI ID' : 'Direct Rent UPI ID'}
                      </label>
                      <Input
                        id="upiId"
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder={
                          kind === 'MESS' ? 'e.g. annapurnamess@upi' : 'e.g. rajeshsthostel@upi'
                        }
                        className="w-full font-mono text-xs"
                      />
                      <p className="text-xs text-slate-500 mt-1">
                        Dormio is 100% free and never takes a cut. Student subscriptions go directly
                        to your account.
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                      <div className="flex justify-between py-1 border-b border-slate-200">
                        <span className="text-slate-500">Facility Title</span>
                        <span className="font-semibold text-slate-800">
                          {title ||
                            (kind === 'MESS' ? 'Annapurna Dining Hall' : 'Untitled Accommodation')}
                        </span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200">
                        <span className="text-slate-500">Location</span>
                        <span className="font-semibold text-slate-800">
                          {locality || 'Hinjawadi'}, {city}
                        </span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200">
                        <span className="text-slate-500">Starting Price</span>
                        <span className="font-semibold text-slate-800">
                          ₹{minRent.toLocaleString('en-IN')}
                          {kind === 'MESS' ? '/month' : '/month per bed'}
                        </span>
                      </div>
                      {kind === 'MESS' ? (
                        <>
                          <div className="flex justify-between py-1 border-b border-slate-200">
                            <span className="text-slate-500">Dietary Policy</span>
                            <span className="font-semibold text-slate-800">
                              {dietaryType === 'PURE_VEG' ? 'Pure Veg' : 'Veg & Non-Veg'}
                            </span>
                          </div>
                          <div className="flex justify-between py-1">
                            <span className="text-slate-500">FSSAI Number</span>
                            <span className="font-semibold text-slate-800 font-mono">
                              {fssaiNumber || 'Pending'}
                            </span>
                          </div>
                        </>
                      ) : (
                        <>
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
                        </>
                      )}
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
                      className={`${kind === 'MESS' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-primary hover:opacity-90'} text-white text-xs font-semibold px-6 py-2 rounded-xl`}
                    >
                      Continue →
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      disabled={loading}
                      onClick={handleSubmit}
                      className={`${kind === 'MESS' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-primary hover:opacity-90'} text-white text-xs font-semibold px-8 py-2.5 rounded-xl shadow-sm`}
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
                      (kind === 'MESS'
                        ? 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80'
                        : 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80')
                    }
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                  <span
                    className={`absolute top-2 left-2 text-white text-xs font-bold px-2 py-0.5 rounded-md shadow-sm ${
                      kind === 'MESS' ? 'bg-emerald-600' : 'bg-primary'
                    }`}
                  >
                    {kind === 'MESS' ? '🍽️ MESS' : kind}
                  </span>
                  <span className="absolute top-2 right-2 bg-white/95 text-slate-800 text-xs font-bold px-2 py-0.5 rounded-md shadow-sm">
                    {kind === 'MESS'
                      ? dietaryType === 'PURE_VEG'
                        ? 'Pure Veg'
                        : 'Veg & Non-Veg'
                      : genderPolicy}
                  </span>
                </div>

                {/* Card content */}
                <div className="p-4 space-y-2">
                  <h3 className="font-heading font-bold text-sm text-foreground truncate">
                    {title ||
                      (kind === 'MESS' ? 'Annapurna Dining Hall' : 'Untitled Accommodation')}
                  </h3>
                  <p className="text-xs text-slate-500">
                    📍 {locality || 'Area name'}, {city}
                  </p>

                  {kind === 'MESS' ? (
                    <>
                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
                        {selectedCuisines.slice(0, 3).map((c) => (
                          <span
                            key={c}
                            className="bg-emerald-50 text-emerald-800 text-xs font-medium px-2 py-0.5 rounded-full border border-emerald-100"
                          >
                            {c}
                          </span>
                        ))}
                      </div>

                      <div className="pt-2 text-xs text-slate-600">
                        <span className="font-semibold text-slate-700">Lunch:</span>{' '}
                        {timings.lunch.start} - {timings.lunch.end}
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                        <div>
                          <span className="text-xs text-slate-400">Monthly Pass</span>
                          <p className="text-sm font-bold text-emerald-700">
                            ₹{minRent.toLocaleString('en-IN')}
                            <span className="text-xs font-normal text-slate-500">/mo</span>
                          </p>
                        </div>
                        <span className="text-xs font-semibold px-2 py-1 bg-emerald-50 text-emerald-700 rounded-md">
                          FSSAI Verified
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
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
                    </>
                  )}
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
