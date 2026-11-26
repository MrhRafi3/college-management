'use client';

import { ArrowLeft, Lock } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

interface LoginResponseEnvelope {
  success: boolean;
  data?: {
    authenticated?: boolean;
    user?: {
      roles?: string[];
    };
  };
  error?: {
    code?: string;
    message?: string;
  };
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'success'; text: string } | null>(
    null,
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    if (!email.trim() || !password) {
      setFeedback({ kind: 'error', text: 'Please enter both your email address and password.' });
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const payload = (await response.json()) as LoginResponseEnvelope;
      if (!response.ok || !payload.success) {
        setFeedback({
          kind: 'error',
          text: payload.error?.message ?? 'Sign-in could not be completed.',
        });
        return;
      }

      setFeedback({
        kind: 'success',
        text: 'Session established via HTTP-only cookie proxy.',
      });
      router.push('/verifications');
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Unable to reach /api/auth/login BFF route.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--saic-surface-muted)] px-4 py-8">
      <div className="w-full max-w-md rounded-2xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-6 shadow-xs sm:p-8">
        <div className="mb-6 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>SAIC Admin (Placeholder Theme)</span>
          </span>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Overview</span>
          </Link>
        </div>

        <h1 className="text-xl font-semibold text-slate-900">Administrator Sign In</h1>
        <p className="mt-1 text-sm text-slate-600">
          Credentials authenticate via the same-origin <code>/api/auth/login</code> BFF cookie
          proxy. Access and refresh tokens remain sealed server-side.
        </p>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="admin-email" className="block text-sm font-medium text-slate-700">
              Email Address
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@saic.edu.example"
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-600 focus:outline-none"
            />
          </div>

          {feedback && (
            <div
              role="alert"
              className={`rounded-lg border px-3 py-2 text-sm ${
                feedback.kind === 'error'
                  ? 'border-red-200 bg-red-50 text-red-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign In via BFF Session'}
          </button>
        </form>
      </div>
    </div>
  );
}
