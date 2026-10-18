// ui-spec: design-system/dormio/pages/owner-onboarding.md
'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

function OwnerOnboardingContent() {
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [kind, setKind] = useState('INDIVIDUAL');
  const [name, setName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [docType, setDocType] = useState('AADHAAR');
  const [docNumber, setDocNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleOrgSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/v1/orgs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          kind,
          upiId: upiId || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.error || 'Failed to create organization');
      }

      const orgId = data.organization.id;

      // Submit KYC doc if provided
      if (docNumber) {
        await fetch(`/api/v1/orgs/${orgId}/kyc`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            documentType: docType,
            documentNumber: docNumber,
            fileUrl: 'https://storage.dormio.in/kyc/sample-doc.pdf',
          }),
        });
      }

      setSuccess(true);
      setTimeout(() => {
        router.push('/owner/properties/new');
      }, 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        {/* Brand header */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 group mb-4">
            <div className="w-10 h-10 rounded-t-xl rounded-b-none bg-primary text-white flex items-center justify-center font-bold text-xl shadow-sm">
              D
            </div>
            <span className="font-heading font-bold text-2xl text-foreground tracking-tight">
              Dormio
            </span>
          </Link>
          <h1 className="text-3xl font-heading font-bold text-foreground">Become a Dormio Owner</h1>
          <p className="mt-2 text-sm text-slate-600">
            List your hostel, PG, or mess with zero middleman commissions and instant direct UPI
            rent.
          </p>
        </div>

        {/* Value Prop Banner */}
        <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 mb-8 flex items-center justify-between text-xs text-orange-950">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center font-bold">
              ✓
            </span>
            <div>
              <p className="font-bold">Zero Commissions Forever</p>
              <p className="text-orange-900">
                Residents scan your QR and pay 100% of rent directly into your bank account.
              </p>
            </div>
          </div>
          <span className="font-semibold text-primary hidden sm:inline">Direct-to-Bank UPI</span>
        </div>

        {/* Onboarding Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-10">
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 text-red-700 text-sm font-medium border border-red-200">
              {error}
            </div>
          )}

          {success ? (
            <div className="text-center py-10">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                ✓
              </div>
              <h2 className="text-2xl font-heading font-bold text-foreground">
                Organization Created!
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Redirecting you to the listing creation wizard...
              </p>
            </div>
          ) : (
            <form onSubmit={handleOrgSubmit} className="space-y-6">
              {/* Kind Selector */}
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-2">
                  Operating As
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      id: 'INDIVIDUAL',
                      label: 'Individual Owner',
                      desc: 'Single PG or hostel operator',
                    },
                    {
                      id: 'BUSINESS',
                      label: 'Business / Company',
                      desc: 'Hostel chain or registered firm',
                    },
                    {
                      id: 'INSTITUTION',
                      label: 'College / Institute',
                      desc: 'University or campus hostel',
                    },
                  ].map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => setKind(item.id)}
                      className={`text-left p-4 rounded-xl border transition-all ${
                        kind === item.id
                          ? 'border-primary bg-orange-50/50 shadow-sm'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <p className="font-semibold text-sm text-foreground">{item.label}</p>
                      <p className="text-xs text-slate-500 mt-1">{item.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Entity Name */}
              <div>
                <label htmlFor="name" className="block text-sm font-semibold text-slate-800 mb-1">
                  {kind === 'INDIVIDUAL' ? 'Owner / Trading Name' : 'Company or Institution Name'}
                </label>
                <Input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={
                    kind === 'INDIVIDUAL'
                      ? 'e.g. Rajesh PG Stays'
                      : 'e.g. Apex Student Living Pvt Ltd'
                  }
                  className="w-full"
                />
              </div>

              {/* UPI ID */}
              <div>
                <label htmlFor="upiId" className="block text-sm font-semibold text-slate-800 mb-1">
                  Direct Rent UPI ID (VPA)
                </label>
                <Input
                  id="upiId"
                  type="text"
                  required
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="e.g. rajesh@okaxis or apexstays@icici"
                  className="w-full font-mono text-sm"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Residents will transfer rent payments directly to this UPI ID.
                </p>
              </div>

              {/* KYC Details */}
              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-sm font-semibold text-slate-800 mb-3">
                  Owner Identity Verification (KYC)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Identity Document Type
                    </label>
                    <select
                      value={docType}
                      onChange={(e) => setDocType(e.target.value)}
                      className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                    >
                      <option value="AADHAAR">Aadhaar Card</option>
                      <option value="PAN">PAN Card</option>
                      <option value="GST">GST Registration</option>
                      <option value="INSTITUTION_AFFILIATION">University Affiliation Letter</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="docNumber"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Document Number / ID
                    </label>
                    <Input
                      id="docNumber"
                      type="text"
                      required
                      value={docNumber}
                      onChange={(e) => setDocNumber(e.target.value)}
                      placeholder="e.g. 1234 5678 9012"
                      className="w-full"
                    />
                  </div>
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:opacity-90 text-white font-semibold py-3 rounded-xl shadow-sm text-base"
              >
                {loading ? 'Submitting details...' : 'Submit & Continue to Listing Setup →'}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function OwnerOnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
          <div className="text-sm text-slate-500">Loading onboarding...</div>
        </div>
      }
    >
      <OwnerOnboardingContent />
    </Suspense>
  );
}
