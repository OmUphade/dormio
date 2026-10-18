// ui-spec: design-system/dormio/pages/auth.md
'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const isJustRegistered = searchParams.get('registered') === 'true';

  const [email, setEmail] = useState('');
  const [status, setStatus] = useState(token ? 'verifying' : 'idle');
  const [message, setMessage] = useState('');
  const [resendLoading, setResendLoading] = useState(false);
  const [resendSent, setResendSent] = useState(false);

  useEffect(() => {
    if (!token) return;

    let isMounted = true;
    async function verify() {
      try {
        const res = await fetch('/api/v1/auth/verify-email/confirm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        });

        const data = await res.json();
        if (!isMounted) return;

        if (res.ok) {
          setStatus('success');
          setMessage(data.message || 'Your email address has been successfully verified.');
        } else {
          setStatus('error');
          setMessage(
            data.message || data.detail || 'This verification link is invalid or has expired.'
          );
        }
      } catch (err) {
        if (!isMounted) return;
        setStatus('error');
        setMessage(err.message || 'An unexpected error occurred during verification.');
      }
    }

    verify();
    return () => {
      isMounted = false;
    };
  }, [token]);

  const handleResend = async (e) => {
    e.preventDefault();
    if (!email) return;

    setResendLoading(true);
    setMessage('');

    try {
      const res = await fetch('/api/v1/auth/verify-email/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      if (res.ok) {
        setResendSent(true);
        setMessage('A fresh verification link has been sent to your email.');
      } else {
        const data = await res.json();
        setMessage(data.message || 'Failed to resend verification email.');
      }
    } catch (err) {
      setMessage(err.message || 'Could not send verification email.');
    } finally {
      setResendLoading(false);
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
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white py-8 px-6 shadow-sm border border-slate-200 rounded-2xl sm:px-10 text-center">
          {status === 'verifying' && (
            <div>
              <div className="w-12 h-12 rounded-full bg-orange-100 text-primary flex items-center justify-center mx-auto mb-4 animate-spin">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
              </div>
              <h2 className="text-xl font-heading font-bold text-foreground">
                Verifying your email...
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Please wait while we confirm your verification link.
              </p>
            </div>
          )}

          {status === 'success' && (
            <div>
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h2 className="text-xl font-heading font-bold text-foreground">Email Verified!</h2>
              <p className="mt-2 text-sm text-slate-600">{message}</p>
              <div className="mt-6">
                <Link href="/login">
                  <Button className="w-full bg-primary hover:opacity-90 text-white font-semibold py-2.5 rounded-xl">
                    Proceed to Sign In
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {status === 'error' && (
            <div>
              <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </div>
              <h2 className="text-xl font-heading font-bold text-foreground">
                Verification Failed
              </h2>
              <p className="mt-2 text-sm text-slate-600">{message}</p>

              <div className="mt-6 pt-6 border-t border-slate-100">
                <p className="text-xs text-slate-500 mb-3">
                  Request a fresh verification link below:
                </p>
                <form onSubmit={handleResend} className="space-y-3">
                  <Input
                    type="email"
                    required
                    placeholder="Enter your email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <Button
                    type="submit"
                    disabled={resendLoading}
                    className="w-full bg-foreground hover:bg-slate-800 text-white font-medium py-2 rounded-xl text-sm"
                  >
                    {resendLoading ? 'Sending...' : 'Send New Link'}
                  </Button>
                </form>
              </div>
            </div>
          )}

          {status === 'idle' && (
            <div>
              <div className="w-12 h-12 rounded-full bg-orange-100 text-primary flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                </svg>
              </div>
              <h2 className="text-xl font-heading font-bold text-foreground">
                {isJustRegistered ? 'Check your inbox' : 'Verify your email'}
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                We sent a secure verification link to your email address. Please click the link to
                activate your account.
              </p>

              {message && (
                <div
                  className={`mt-4 p-3 rounded-xl text-xs font-medium ${resendSent ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700'}`}
                >
                  {message}
                </div>
              )}

              <div className="mt-6 pt-6 border-t border-slate-100 text-left">
                <p className="text-xs font-medium text-slate-700 mb-2">Didn't receive the email?</p>
                <form onSubmit={handleResend} className="space-y-3">
                  <Input
                    type="email"
                    required
                    placeholder="Confirm your email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <Button
                    type="submit"
                    disabled={resendLoading}
                    className="w-full bg-foreground hover:bg-slate-800 text-white font-medium py-2 rounded-xl text-sm"
                  >
                    {resendLoading ? 'Sending...' : 'Resend Verification Email'}
                  </Button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
          <div className="text-sm text-slate-500">Loading verification...</div>
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
