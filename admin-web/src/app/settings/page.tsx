'use client';

import { Settings } from 'lucide-react';
import { AdminShell, useAdminSession } from '@/components/admin-shell';
import { PageHeader, StatusBadge } from '@/components/ui/admin-ui';

export default function SettingsPage() {
  const { user, authenticated } = useAdminSession();

  return (
    <AdminShell>
      <div className="mx-auto max-w-4xl space-y-6">
        <PageHeader
          breadcrumbs={[{ label: 'Overview', href: '/' }, { label: 'Settings' }]}
          icon={<Settings className="h-6 w-6 text-slate-700" aria-hidden="true" />}
          title="Portal Account & Institutional Settings"
          description="Inspect signed-in administrator permissions, institutional timezone defaults, and branding placeholder policy."
        />

        <section className="rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-5">
          <h2 className="text-sm font-semibold text-slate-900">Signed-In Administrator</h2>
          {!authenticated || !user ? (
            <p className="mt-2 text-sm text-slate-600">
              No active administrator profile loaded. Sign in to inspect your server-side roles and
              permissions.
            </p>
          ) : (
            <dl className="mt-3 space-y-2.5 text-sm">
              <div className="flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Full Name</dt>
                <dd className="font-medium text-slate-900">{user.fullName}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Email</dt>
                <dd className="font-medium text-slate-900">{user.email}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Account Status</dt>
                <dd>
                  <StatusBadge status={user.accountStatus} />
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Assigned Roles</dt>
                <dd className="font-medium text-slate-900">{user.roles.join(', ')}</dd>
              </div>
              <div className="pt-1">
                <dt className="text-xs font-medium text-slate-500">Server-Granted Permissions</dt>
                <dd className="mt-2 flex flex-wrap gap-1.5">
                  {user.permissions.map((perm) => (
                    <span
                      key={perm}
                      className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-700"
                    >
                      {perm}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
          )}
        </section>

        <section className="rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-5">
          <h2 className="text-sm font-semibold text-slate-900">Institutional Policy</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-slate-500">Default Display Timezone</dt>
              <dd className="font-medium text-slate-900">Asia/Dhaka (UTC+06:00)</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-slate-500">Branding Status (SRS §10.1)</dt>
              <dd className="font-medium text-slate-900">
                Neutral placeholder palette pending official SAIC assets
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </AdminShell>
  );
}
