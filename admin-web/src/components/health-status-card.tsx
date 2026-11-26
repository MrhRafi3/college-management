'use client';

import { CheckCircle2, RefreshCw, ServerCrash } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchBffHealth, type BffHealthPayload } from '@/lib/api-client';

type HealthState =
  | { status: 'loading' }
  | { status: 'ready'; payload: BffHealthPayload }
  | { status: 'error'; message: string };

export function HealthStatusCard() {
  const [state, setState] = useState<HealthState>({ status: 'loading' });

  async function handleRefresh() {
    setState({ status: 'loading' });
    try {
      const result = await fetchBffHealth();
      if (result.success) {
        setState({ status: 'ready', payload: result.data });
      } else {
        setState({ status: 'error', message: result.error.message });
      }
    } catch {
      setState({ status: 'error', message: 'Unable to reach /api/health BFF endpoint' });
    }
  }

  useEffect(() => {
    let cancelled = false;
    fetchBffHealth()
      .then((result) => {
        if (cancelled) return;
        if (result.success) {
          setState({ status: 'ready', payload: result.data });
        } else {
          setState({ status: 'error', message: result.error.message });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({ status: 'error', message: 'Unable to reach /api/health BFF endpoint' });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section
      aria-label="Backend API Readiness"
      className="rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Backend &amp; PostgreSQL Readiness
          </h2>
          <p className="text-sm text-slate-600">
            Queried via same-origin BFF endpoint <code>/api/health</code>
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRefresh()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      <div className="mt-4">
        {state.status === 'loading' && (
          <p className="text-sm text-slate-600">Checking backend readiness...</p>
        )}

        {state.status === 'ready' && (
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-xs font-medium text-slate-500">API Status</dt>
              <dd className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{state.payload.status}</span>
              </dd>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-xs font-medium text-slate-500">Database</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {state.payload.database}
              </dd>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-xs font-medium text-slate-500">Storage Driver</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {state.payload.storageDriver}
              </dd>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-xs font-medium text-slate-500">UTC Timestamp</dt>
              <dd className="mt-1 truncate text-xs font-medium text-slate-700">
                {state.payload.timestampUtc}
              </dd>
            </div>
          </dl>
        )}

        {state.status === 'error' && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
          >
            <ServerCrash className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{state.message}</span>
          </div>
        )}
      </div>
    </section>
  );
}
