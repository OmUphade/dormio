// ui-spec: design-system/dormio/pages/auth.md
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [guardianConsent, setGuardianConsent] = useState(true);
  const [isMinor, setIsMinor] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Password validation checks
  const hasMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const isPasswordValid = hasMinLength && hasUpper && hasLower && hasNumber;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isPasswordValid) {
      setError('Please fulfill all password requirements before continuing.');
      return;
    }

    if (!agreeTerms) {
      setError('You must agree to the Terms of Service and Privacy Policy.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/v1/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, phone, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.message || data.detail || 'Registration failed. Please check your inputs.'
        );
      }

      router.push('/verify-email?registered=true');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-flex items-center gap-2 group">
          <div className="w-10 h-10 rounded-t-xl rounded-b-none bg-primary text-white flex items-center justify-center font-bold text-xl shadow-sm">
            D
          </div>
          <span className="font-heading font-bold text-2xl text-foreground tracking-tight">
            Dormio
          </span>
        </Link>
        <h1 className="mt-6 text-3xl font-heading font-bold text-foreground tracking-tight">
          Create your account
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Find verified hostels, PGs and messes with zero brokerage
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200 rounded-2xl sm:px-10">
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium flex items-center gap-2">
              <svg
                className="w-5 h-5 shrink-0 text-red-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
              <span>{error}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-slate-800 mb-1">
                Full Name
              </label>
              <Input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Rohit Verma"
                className="w-full"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-800 mb-1">
                Email Address
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rohit@example.com"
                className="w-full"
              />
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-slate-800 mb-1">
                Mobile Number
              </label>
              <Input
                id="phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+919876543210"
                className="w-full"
              />
              <span className="text-xs text-slate-500 mt-1 block">
                Include country code (e.g. +91)
              </span>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-800 mb-1">
                Password
              </label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full"
              />

              {/* Password strength checklist */}
              <div className="mt-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                <div
                  className={`flex items-center gap-1.5 ${hasMinLength ? 'text-emerald-700 font-medium' : 'text-slate-500'}`}
                >
                  <span>{hasMinLength ? '✓' : '○'}</span>
                  <span>At least 8 characters</span>
                </div>
                <div
                  className={`flex items-center gap-1.5 ${hasUpper ? 'text-emerald-700 font-medium' : 'text-slate-500'}`}
                >
                  <span>{hasUpper ? '✓' : '○'}</span>
                  <span>One uppercase letter</span>
                </div>
                <div
                  className={`flex items-center gap-1.5 ${hasLower ? 'text-emerald-700 font-medium' : 'text-slate-500'}`}
                >
                  <span>{hasLower ? '✓' : '○'}</span>
                  <span>One lowercase letter</span>
                </div>
                <div
                  className={`flex items-center gap-1.5 ${hasNumber ? 'text-emerald-700 font-medium' : 'text-slate-500'}`}
                >
                  <span>{hasNumber ? '✓' : '○'}</span>
                  <span>One number</span>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex items-start">
                <input
                  id="agree-terms"
                  name="agree-terms"
                  type="checkbox"
                  required
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="h-4 w-4 mt-0.5 text-primary focus:ring-primary border-border rounded"
                />
                <label
                  htmlFor="agree-terms"
                  className="ml-2 block text-xs text-muted-foreground select-none leading-relaxed"
                >
                  I explicitly consent under the DPDP Act 2023 and agree to the{' '}
                  <a href="/terms" className="text-accent hover:underline">
                    Terms of Service
                  </a>{' '}
                  and{' '}
                  <a href="/privacy" className="text-accent hover:underline">
                    Privacy Policy
                  </a>
                  .
                </label>
              </div>

              <div className="flex items-start">
                <input
                  id="guardian-consent"
                  name="guardian-consent"
                  type="checkbox"
                  checked={guardianConsent}
                  onChange={(e) => setGuardianConsent(e.target.checked)}
                  className="h-4 w-4 mt-0.5 text-primary focus:ring-primary border-border rounded"
                />
                <label
                  htmlFor="guardian-consent"
                  className="ml-2 block text-xs text-muted-foreground select-none leading-relaxed"
                >
                  Allow outpass, gate &amp; emergency alerts to my designated guardian (separate
                  DPDP consent).
                </label>
              </div>

              <div className="flex items-start">
                <input
                  id="is-minor"
                  name="is-minor"
                  type="checkbox"
                  checked={isMinor}
                  onChange={(e) => setIsMinor(e.target.checked)}
                  className="h-4 w-4 mt-0.5 text-primary focus:ring-primary border-border rounded"
                />
                <label
                  htmlFor="is-minor"
                  className="ml-2 block text-xs text-muted-foreground select-none leading-relaxed"
                >
                  I am under 18 years old (guardian verification required before stay check-in).
                </label>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-primary hover:opacity-90 text-white font-semibold py-2.5 rounded-xl transition-colors shadow-sm mt-2"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link
              href="/login"
              className="font-semibold text-accent hover:underline transition-colors"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
