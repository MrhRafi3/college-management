'use client';

import { CheckSquare, Eye } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import {
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  PageHeader,
  StatusBadge,
} from '@/components/ui/admin-ui';
import {
  proxyFetch,
  type AcademicOverviewPayload,
  type AttendanceSessionDetail,
  type AttendanceSessionSummary,
} from '@/lib/proxy-client';

export default function AttendancePage() {
  const [sessions, setSessions] = useState<AttendanceSessionSummary[]>([]);
  const [overview, setOverview] = useState<AcademicOverviewPayload | null>(null);
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [selectedDetail, setSelectedDetail] = useState<AttendanceSessionDetail | null>(null);
  const [editStatuses, setEditStatuses] = useState<
    Record<string, 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED'>
  >({});
  const [correctionReason, setCorrectionReason] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [sessionsLoadError, setSessionsLoadError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);

  const loadSessions = useCallback(async (deptId: string) => {
    setLoading(true);
    const query = deptId ? `?departmentId=${encodeURIComponent(deptId)}` : '';
    const res = await proxyFetch<AttendanceSessionSummary[]>(`admin/attendance/sessions${query}`);
    if (res.success) {
      setSessions(res.data);
      setSessionsLoadError(null);
    } else {
      setSessions([]);
      setSessionsLoadError(res.error.message);
      setBanner({ kind: 'error', text: res.error.message });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      proxyFetch<AttendanceSessionSummary[]>('admin/attendance/sessions'),
      proxyFetch<AcademicOverviewPayload>('admin/academics/overview'),
    ]).then(([sRes, aRes]) => {
      if (!active) return;
      if (sRes.success) setSessions(sRes.data);
      else {
        setSessions([]);
        setSessionsLoadError(sRes.error.message);
        setBanner({ kind: 'error', text: sRes.error.message });
      }
      if (aRes.success) setOverview(aRes.data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  async function inspectSession(sessionId: string) {
    setBanner(null);
    const res = await proxyFetch<AttendanceSessionDetail>(`attendance/sessions/${sessionId}`);
    if (!res.success) {
      setBanner({ kind: 'error', text: res.error.message });
      return;
    }
    setSelectedDetail(res.data);
    const map: Record<string, 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED'> = {};
    for (const r of res.data.records) {
      map[r.studentProfileId] = r.status;
    }
    setEditStatuses(map);
    setCorrectionReason('');
  }

  function requestCorrection() {
    if (!selectedDetail) return;
    if (correctionReason.trim().length < 5) {
      setBanner({
        kind: 'error',
        text: 'Please provide an audit reason of at least 5 characters before correcting attendance.',
      });
      return;
    }
    setConfirmOpen(true);
  }

  async function submitCorrection() {
    if (!selectedDetail) return;
    setBusy(true);
    const records = Object.entries(editStatuses).map(([studentProfileId, status]) => ({
      studentProfileId,
      status,
    }));
    const res = await proxyFetch<AttendanceSessionDetail>(
      `attendance/sessions/${selectedDetail.id}/correct`,
      {
        method: 'PATCH',
        body: JSON.stringify({ reason: correctionReason.trim(), records }),
      },
    );
    setBusy(false);
    setConfirmOpen(false);
    if (!res.success) {
      setBanner({ kind: 'error', text: res.error.message });
      return;
    }
    setBanner({ kind: 'success', text: 'Attendance session corrected and audit logged.' });
    await loadSessions(departmentFilter);
    await inspectSession(selectedDetail.id);
  }

  return (
    <AdminShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <PageHeader
          breadcrumbs={[{ label: 'Overview', href: '/' }, { label: 'Attendance' }]}
          icon={<CheckSquare className="h-6 w-6 text-slate-700" aria-hidden="true" />}
          title="Attendance Oversight & Audit"
          description="Inspect faculty-submitted attendance sessions and perform audited corrections when authorized."
          actions={
            <select
              aria-label="Filter by department"
              value={departmentFilter}
              onChange={(e) => {
                const next = e.target.value;
                setDepartmentFilter(next);
                void loadSessions(next);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
            >
              <option value="">All Departments</option>
              {(overview?.departments ?? []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} — {d.name}
                </option>
              ))}
            </select>
          }
        />

        {banner && <ErrorBanner kind={banner.kind} message={banner.text} />}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section
            aria-busy={loading}
            className="rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] lg:col-span-7"
          >
            <div className="border-b border-[var(--saic-border)] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900">
                Attendance Sessions ({sessions.length})
              </h2>
            </div>
            {loading ? (
              <LoadingSkeleton rows={4} />
            ) : sessionsLoadError ? (
              <div className="space-y-3 p-5" role="status">
                <p className="text-sm text-slate-600">Attendance sessions could not be loaded.</p>
                <button
                  type="button"
                  onClick={() => {
                    setBanner(null);
                    void loadSessions(departmentFilter);
                  }}
                  className="rounded-lg border border-[var(--saic-border)] bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Try again
                </button>
              </div>
            ) : sessions.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={<CheckSquare className="h-8 w-8" aria-hidden="true" />}
                  title="No Attendance Sessions Recorded"
                  description="Sessions submitted by teachers will appear here."
                />
              </div>
            ) : (
              <ul className="divide-y divide-slate-200">
                {sessions.map((s) => (
                  <li
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs"
                  >
                    <div className="space-y-1">
                      <p className="font-semibold text-slate-900">
                        {s.subjectOffering.subject.code} — {s.subjectOffering.subject.name} (
                        {s.subjectOffering.section.name})
                      </p>
                      <p className="text-slate-600">
                        Date: {s.sessionDate.slice(0, 10)} • Teacher: {s.teacherName ?? 'Faculty'}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge status={`Present: ${s.counts.present}`} />
                        <StatusBadge status={`Late: ${s.counts.late}`} />
                        <StatusBadge status={`Absent: ${s.counts.absent}`} />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void inspectSession(s.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Inspect</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-5 lg:col-span-5">
            {!selectedDetail ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Select an attendance session to review records or perform an audited correction.
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {selectedDetail.subjectOffering.subject.code} •{' '}
                    {selectedDetail.sessionDate.slice(0, 10)}
                  </h2>
                  <p className="text-xs text-slate-600">
                    Section {selectedDetail.subjectOffering.section.name} • Marked by{' '}
                    {selectedDetail.teacherProfile.user.fullName}
                  </p>
                </div>

                <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 px-3 text-xs">
                  {selectedDetail.records.map((rec) => (
                    <li key={rec.id} className="flex items-center justify-between gap-2 py-2">
                      <div>
                        <p className="font-medium text-slate-900">
                          {rec.studentProfile.user.fullName}
                        </p>
                        <p className="text-slate-500">{rec.studentProfile.studentIdNumber}</p>
                      </div>
                      <select
                        aria-label={`Status for ${rec.studentProfile.studentIdNumber}`}
                        value={editStatuses[rec.studentProfileId] ?? rec.status}
                        onChange={(e) =>
                          setEditStatuses((prev) => ({
                            ...prev,
                            [rec.studentProfileId]: e.target.value as
                              'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED',
                          }))
                        }
                        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                      >
                        <option value="PRESENT">PRESENT</option>
                        <option value="LATE">LATE</option>
                        <option value="ABSENT">ABSENT</option>
                        <option value="EXCUSED">EXCUSED</option>
                      </select>
                    </li>
                  ))}
                </ul>

                <div>
                  <label
                    htmlFor="correction-reason"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Correction Audit Reason (required)
                  </label>
                  <textarea
                    id="correction-reason"
                    rows={2}
                    value={correctionReason}
                    onChange={(e) => setCorrectionReason(e.target.value)}
                    placeholder="Reason for modifying submitted attendance..."
                    className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={requestCorrection}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  Save Audited Correction
                </button>
              </div>
            )}
          </section>
        </div>

        <ConfirmDialog
          open={confirmOpen}
          busy={busy}
          title="Confirm Attendance Correction"
          message="This will update the submitted attendance records and write an audit log entry. Continue?"
          confirmLabel="Confirm Correction"
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => void submitCorrection()}
        />
      </div>
    </AdminShell>
  );
}
