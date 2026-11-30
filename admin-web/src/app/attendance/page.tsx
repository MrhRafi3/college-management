'use client';

import {
  AlertCircle,
  CalendarDays,
  CheckSquare,
  ChevronRight,
  Clock3,
  Eye,
  FilterX,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import { ConfirmDialog, EmptyState, ErrorBanner, LoadingSkeleton } from '@/components/ui/admin-ui';
import {
  proxyFetch,
  type AcademicOverviewPayload,
  type AttendanceSessionDetail,
  type AttendanceSessionSummary,
} from '@/lib/proxy-client';

type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

function StatusPill({ status, count }: { status: AttendanceStatus; count: number }) {
  const style: Record<AttendanceStatus, string> = {
    PRESENT: 'bg-[#e8eddc] text-[#536632]',
    ABSENT: 'bg-[#f6e6df] text-[#9b503d]',
    LATE: 'bg-[#fff1d1] text-[#8c6321]',
    EXCUSED: 'bg-[#eee9e2] text-[#665b50]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[.67rem] font-semibold ${style[status]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {status.charAt(0) + status.slice(1).toLowerCase()}{' '}
      <span className="tabular-nums">{count}</span>
    </span>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  note,
  tint,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  note: string;
  tint: string;
}) {
  return (
    <article className="group rounded-2xl border border-[var(--saic-border)] bg-white/85 p-4 shadow-[0_8px_28px_rgba(71,60,51,.045)] backdrop-blur transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(71,60,51,.08)] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[.67rem] font-bold uppercase tracking-[.15em] text-[var(--saic-ink-muted)]">
            {label}
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-[var(--saic-brown)] sm:text-[1.8rem]">
            {value}
          </p>
          <p className="mt-1 text-xs text-[var(--saic-ink-muted)]">{note}</p>
        </div>
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tint}`}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
    </article>
  );
}

export default function AttendancePage() {
  const [sessions, setSessions] = useState<AttendanceSessionSummary[]>([]);
  const [overview, setOverview] = useState<AcademicOverviewPayload | null>(null);
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [offeringFilter, setOfferingFilter] = useState('');
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedDetail, setSelectedDetail] = useState<AttendanceSessionDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editStatuses, setEditStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [correctionReason, setCorrectionReason] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [sessionsLoadError, setSessionsLoadError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);

  const loadSessions = useCallback(
    async (
      filters: { departmentId?: string; sectionId?: string; subjectOfferingId?: string } = {},
    ) => {
      setLoading(true);
      setSessionsLoadError(null);
      const params = new URLSearchParams();
      if (filters.departmentId) params.set('departmentId', filters.departmentId);
      if (filters.sectionId) params.set('sectionId', filters.sectionId);
      if (filters.subjectOfferingId) params.set('subjectOfferingId', filters.subjectOfferingId);
      const query = params.size ? `?${params.toString()}` : '';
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
    },
    [],
  );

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
      else setBanner({ kind: 'error', text: aRes.error.message });
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const filteredSessions = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return sessions.filter((session) => {
      const matchesDate = !dateFilter || session.sessionDate.slice(0, 10) === dateFilter;
      const matchesSearch =
        !term ||
        [
          session.subjectOffering.subject.code,
          session.subjectOffering.subject.name,
          session.subjectOffering.section.name,
          session.teacherName ?? '',
        ].some((value) => value.toLocaleLowerCase().includes(term));
      return matchesDate && matchesSearch;
    });
  }, [sessions, search, dateFilter]);

  const totals = useMemo(
    () =>
      filteredSessions.reduce(
        (sum, session) => ({
          sessions: sum.sessions + 1,
          students: sum.students + session.counts.total,
          present: sum.present + session.counts.present,
          absent: sum.absent + session.counts.absent,
          late: sum.late + session.counts.late,
          excused: sum.excused + session.counts.excused,
        }),
        { sessions: 0, students: 0, present: 0, absent: 0, late: 0, excused: 0 },
      ),
    [filteredSessions],
  );

  const filteredOfferings = useMemo(
    () =>
      (overview?.offerings ?? []).filter((offering) => {
        const section = overview?.sections.find((item) => item.id === offering.sectionId);
        const batch = overview?.batches.find((item) => item.id === section?.batchId);
        return !departmentFilter || batch?.departmentId === departmentFilter;
      }),
    [overview, departmentFilter],
  );

  async function applyApiFilters(
    nextDepartment = departmentFilter,
    nextSection = sectionFilter,
    nextOffering = offeringFilter,
  ) {
    const filteredOverview = overview;
    const section = filteredOverview?.sections.find((item) => item.id === nextSection);
    const sectionBatch = filteredOverview?.batches.find((item) => item.id === section?.batchId);
    const safeSection =
      nextDepartment && sectionBatch?.departmentId !== nextDepartment ? '' : nextSection;
    setSectionFilter(safeSection);
    setOfferingFilter(nextOffering);
    await loadSessions({
      departmentId: nextDepartment,
      sectionId: safeSection,
      subjectOfferingId: nextOffering,
    });
  }

  async function inspectSession(sessionId: string) {
    setBanner(null);
    setDetailLoading(true);
    const res = await proxyFetch<AttendanceSessionDetail>(`attendance/sessions/${sessionId}`);
    setDetailLoading(false);
    if (!res.success) {
      setBanner({ kind: 'error', text: res.error.message });
      return;
    }
    setSelectedDetail(res.data);
    const map: Record<string, AttendanceStatus> = {};
    for (const record of res.data.records) map[record.studentProfileId] = record.status;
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
    await loadSessions({
      departmentId: departmentFilter,
      sectionId: sectionFilter,
      subjectOfferingId: offeringFilter,
    });
    await inspectSession(selectedDetail.id);
  }

  function clearFilters() {
    setDepartmentFilter('');
    setSectionFilter('');
    setOfferingFilter('');
    setSearch('');
    setDateFilter('');
    void loadSessions();
  }

  const departmentName = (overview?.departments ?? []).find(
    (item) => item.id === departmentFilter,
  )?.name;
  const sectionOptions = (overview?.sections ?? []).filter((section) => {
    if (!departmentFilter) return true;
    const batch = overview?.batches.find((item) => item.id === section.batchId);
    return batch?.departmentId === departmentFilter;
  });

  return (
    <AdminShell>
      <main className="saic-page-enter mx-auto max-w-[1440px] space-y-6 pb-10">
        <section className="relative isolate overflow-hidden rounded-[1.65rem] bg-[linear-gradient(118deg,#473c33_0%,#596748_54%,#8d9f5e_100%)] px-5 py-6 text-white shadow-[0_22px_55px_rgba(71,60,51,.16)] sm:px-8 sm:py-8 lg:px-10">
          <div className="pointer-events-none absolute -right-14 -top-24 h-64 w-64 rounded-full border border-white/15 bg-white/[.045] blur-[1px]" />
          <div className="pointer-events-none absolute right-[18%] top-8 h-32 w-32 rounded-full bg-[#fec868]/10 blur-3xl" />
          <div className="relative flex flex-col justify-between gap-6 xl:flex-row xl:items-end">
            <div className="max-w-2xl">
              <nav
                aria-label="Breadcrumb"
                className="mb-4 flex items-center gap-2 text-xs text-white/65"
              >
                <span>Workspace</span>
                <ChevronRight className="h-3 w-3" aria-hidden="true" />
                <span className="font-semibold text-[#ffe0a0]">Attendance</span>
              </nav>
              <p className="text-[.65rem] font-bold uppercase tracking-[.23em] text-[#ffe0a0]">
                Academic operations · oversight
              </p>
              <h1 className="mt-2 text-[clamp(1.9rem,4vw,3.15rem)] font-semibold tracking-[-.045em]">
                Attendance workspace
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-white/75">
                Review submitted class sessions, follow attendance patterns, and manage audited
                corrections with a clear record of every change.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {departmentFilter && (
                <span className="inline-flex min-h-10 items-center rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-medium text-white/90">
                  {departmentName ?? 'Department filter'}
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  setBanner(null);
                  void loadSessions({
                    departmentId: departmentFilter,
                    sectionId: sectionFilter,
                    subjectOfferingId: offeringFilter,
                  });
                }}
                disabled={loading}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 text-sm font-semibold text-white backdrop-blur hover:bg-white/15 disabled:opacity-60"
                aria-label="Refresh attendance sessions"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />{' '}
                Refresh
              </button>
            </div>
          </div>
          <div className="relative mt-7 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/15 pt-4 text-xs text-white/70">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5 text-[#ffe0a0]" aria-hidden="true" />{' '}
              Permission-aware audited corrections
            </span>
            <span className="inline-flex items-center gap-2">
              <Clock3 className="h-3.5 w-3.5 text-[#ffe0a0]" aria-hidden="true" /> Latest 100
              submitted sessions
            </span>
          </div>
        </section>

        {banner && <ErrorBanner kind={banner.kind} message={banner.text} />}

        <section
          aria-label="Attendance summary"
          aria-busy={loading}
          className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5"
        >
          {[
            {
              label: 'Sessions',
              value: totals.sessions,
              note: 'in current result set',
              icon: <CheckSquare className="h-4 w-4" />,
              tint: 'bg-[var(--saic-sage-soft)] text-[var(--saic-sage-dark)]',
            },
            {
              label: 'Students marked',
              value: totals.students,
              note: 'across these sessions',
              icon: <Users className="h-4 w-4" />,
              tint: 'bg-[#fff1d1] text-[#8c6321]',
            },
            {
              label: 'Present',
              value: totals.present,
              note: `${totals.students ? Math.round((totals.present / totals.students) * 100) : 0}% of records`,
              icon: <span className="h-2.5 w-2.5 rounded-full bg-current" />,
              tint: 'bg-[var(--saic-sage-soft)] text-[var(--saic-sage-dark)]',
            },
            {
              label: 'Absent',
              value: totals.absent,
              note: 'records marked absent',
              icon: <span className="h-2.5 w-2.5 rounded-full bg-current" />,
              tint: 'bg-[#f6e6df] text-[#9b503d]',
            },
            {
              label: 'Late · excused',
              value: totals.late + totals.excused,
              note: `${totals.late} late · ${totals.excused} excused`,
              icon: <Clock3 className="h-4 w-4" />,
              tint: 'bg-[#eee9e2] text-[var(--saic-brown)]',
            },
          ].map((item) =>
            loading ? (
              <div
                key={item.label}
                className="h-[104px] animate-pulse rounded-2xl border border-[var(--saic-border)] bg-white/80"
              />
            ) : (
              <SummaryCard key={item.label} {...item} />
            ),
          )}
        </section>

        <section className="overflow-hidden rounded-[1.5rem] border border-[var(--saic-border)] bg-white/80 shadow-[0_16px_44px_rgba(71,60,51,.055)] backdrop-blur">
          <div className="flex flex-col justify-between gap-3 border-b border-[var(--saic-border)] px-4 py-4 sm:flex-row sm:items-center sm:px-6">
            <div>
              <p className="text-[.65rem] font-bold uppercase tracking-[.18em] text-[var(--saic-sage-dark)]">
                Session directory
              </p>
              <h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--saic-brown)]">
                Submitted attendance
              </h2>
              <p className="mt-1 text-xs text-[var(--saic-ink-muted)]">
                Showing {filteredSessions.length} of {sessions.length} loaded sessions
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-full bg-[var(--saic-surface-muted)] px-3 py-2 text-[.68rem] font-semibold text-[var(--saic-ink-muted)]">
              <span className="h-2 w-2 rounded-full bg-[var(--saic-sage)]" /> API-backed records
            </div>
          </div>
          <div className="grid gap-2.5 border-b border-[var(--saic-border)] bg-[#fbfaf6]/75 p-4 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1.4fr)_repeat(4,minmax(140px,1fr))_auto] sm:px-6">
            <label className="relative block sm:col-span-2 xl:col-span-1">
              <span className="sr-only">Search sessions</span>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--saic-ink-muted)]"
                aria-hidden="true"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search subject, section, teacher"
                className="h-11 w-full rounded-xl border bg-white pl-10 pr-3 text-sm text-[var(--saic-brown)] placeholder:text-slate-400 focus:border-[var(--saic-sage)] focus:ring-4 focus:ring-[#8d9f5e]/10"
              />
            </label>
            <label>
              <span className="sr-only">Filter by department</span>
              <select
                aria-label="Filter by department"
                value={departmentFilter}
                onChange={(event) => {
                  const value = event.target.value;
                  setDepartmentFilter(value);
                  setSectionFilter('');
                  setOfferingFilter('');
                  void applyApiFilters(value, '', '');
                }}
                className="h-11 w-full rounded-xl border bg-white px-3 text-xs font-medium text-[var(--saic-brown)]"
              >
                <option value="">All departments</option>
                {(overview?.departments ?? []).map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.code} · {department.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="sr-only">Filter by class section</span>
              <select
                aria-label="Filter by class section"
                value={sectionFilter}
                onChange={(event) => {
                  const value = event.target.value;
                  setSectionFilter(value);
                  setOfferingFilter('');
                  void applyApiFilters(departmentFilter, value, '');
                }}
                className="h-11 w-full rounded-xl border bg-white px-3 text-xs font-medium text-[var(--saic-brown)]"
              >
                <option value="">All classes</option>
                {sectionOptions.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.name} · {section.code}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="sr-only">Filter by subject</span>
              <select
                aria-label="Filter by subject"
                value={offeringFilter}
                onChange={(event) => {
                  const value = event.target.value;
                  setOfferingFilter(value);
                  void applyApiFilters(departmentFilter, sectionFilter, value);
                }}
                className="h-11 w-full rounded-xl border bg-white px-3 text-xs font-medium text-[var(--saic-brown)]"
              >
                <option value="">All subjects</option>
                {filteredOfferings
                  .filter((offering) => !sectionFilter || offering.sectionId === sectionFilter)
                  .map((offering) => (
                    <option key={offering.id} value={offering.id}>
                      {offering.subject.code} · {offering.subject.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className="relative">
              <span className="sr-only">Filter by session date</span>
              <CalendarDays
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--saic-ink-muted)]"
                aria-hidden="true"
              />
              <input
                aria-label="Filter by session date"
                type="date"
                value={dateFilter}
                onChange={(event) => setDateFilter(event.target.value)}
                className="h-11 w-full rounded-xl border bg-white pl-10 pr-2 text-xs font-medium text-[var(--saic-brown)]"
              />
            </label>
            <button
              type="button"
              onClick={clearFilters}
              disabled={
                !search && !dateFilter && !departmentFilter && !sectionFilter && !offeringFilter
              }
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[var(--saic-sage-dark)] hover:bg-[var(--saic-sage-soft)]/60 disabled:opacity-40"
            >
              <FilterX className="h-3.5 w-3.5" aria-hidden="true" /> Clear
            </button>
          </div>

          {sessionsLoadError ? (
            <div role="status" className="px-5 py-12 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#f6e6df] text-[#9b503d]">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-4 text-sm font-semibold text-[var(--saic-brown)]">
                Attendance sessions could not be loaded.
              </p>
              <p className="mt-1 text-xs text-[var(--saic-ink-muted)]">{sessionsLoadError}</p>
              <button
                type="button"
                onClick={() => {
                  setBanner(null);
                  void loadSessions({
                    departmentId: departmentFilter,
                    sectionId: sectionFilter,
                    subjectOfferingId: offeringFilter,
                  });
                }}
                className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[var(--saic-sage-dark)] px-4 text-sm font-semibold text-white hover:bg-[#566833]"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again
              </button>
            </div>
          ) : loading ? (
            <div className="p-5">
              <LoadingSkeleton rows={5} />
            </div>
          ) : filteredSessions.length === 0 ? (
            <div className="px-5 py-12">
              <EmptyState
                icon={<CheckSquare className="h-8 w-8" aria-hidden="true" />}
                title={
                  sessions.length
                    ? 'No sessions match these filters'
                    : 'No Attendance Sessions Recorded'
                }
                description={
                  sessions.length
                    ? 'Adjust the search or clear filters to see more submitted sessions.'
                    : 'Sessions submitted by teachers will appear here.'
                }
              />
              {sessions.length > 0 && (
                <div className="mt-3 text-center">
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="min-h-10 rounded-xl px-4 text-xs font-semibold text-[var(--saic-sage-dark)] hover:bg-[var(--saic-sage-soft)]/60"
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="grid min-w-0 lg:grid-cols-[minmax(0,1.05fr)_minmax(350px,.95fr)]">
              <div className="min-w-0 border-b border-[var(--saic-border)] lg:border-b-0 lg:border-r">
                <div className="hidden grid-cols-[minmax(0,1.45fr)_minmax(100px,.8fr)_auto] gap-3 bg-[var(--saic-surface-muted)] px-5 py-3 text-[.62rem] font-bold uppercase tracking-[.13em] text-[var(--saic-ink-muted)] md:grid">
                  <span>Class session</span>
                  <span>Attendance</span>
                  <span>Review</span>
                </div>
                <ul className="divide-y divide-[var(--saic-border)]">
                  {filteredSessions.map((session) => {
                    const selected = selectedDetail?.id === session.id;
                    return (
                      <li
                        key={session.id}
                        className={`transition-colors ${selected ? 'bg-[var(--saic-sage-soft)]/45' : 'hover:bg-[#fbfaf6]'}`}
                      >
                        <div className="grid gap-3 px-4 py-4 sm:px-5 md:grid-cols-[minmax(0,1.45fr)_minmax(100px,.8fr)_auto] md:items-center">
                          <div className="min-w-0">
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[linear-gradient(145deg,#e9eedf,#dce5cb)] text-[var(--saic-sage-dark)]">
                                <CheckSquare className="h-4 w-4" aria-hidden="true" />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-[var(--saic-brown)]">
                                  {session.subjectOffering.subject.code}{' '}
                                  <span className="font-normal text-[var(--saic-ink-muted)]">
                                    · {session.subjectOffering.subject.name}
                                  </span>
                                </p>
                                <p className="mt-0.5 truncate text-xs text-[var(--saic-ink-muted)]">
                                  {session.subjectOffering.section.name} ·{' '}
                                  {session.teacherName ?? 'Faculty'}
                                </p>
                              </div>
                            </div>
                            <p className="mt-2 pl-11 text-[.68rem] text-[var(--saic-ink-muted)]">
                              {session.sessionDate.slice(0, 10)} <span className="px-1">·</span>{' '}
                              {session.counts.total} students marked
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-1.5 md:flex-col md:items-start">
                            <StatusPill status="PRESENT" count={session.counts.present} />
                            <StatusPill status="ABSENT" count={session.counts.absent} />
                            <div className="flex gap-1.5">
                              <StatusPill status="LATE" count={session.counts.late} />
                              <StatusPill status="EXCUSED" count={session.counts.excused} />
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => void inspectSession(session.id)}
                            disabled={detailLoading}
                            aria-pressed={selected}
                            className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold disabled:opacity-60 ${selected ? 'border-[var(--saic-sage)] bg-[var(--saic-sage-soft)] text-[var(--saic-sage-dark)]' : 'border-[var(--saic-border-strong)] bg-white text-[var(--saic-brown)] hover:border-[var(--saic-sage)] hover:text-[var(--saic-sage-dark)]'}`}
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            {detailLoading && !selected ? 'Opening…' : 'Inspect'}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <p className="border-t border-[var(--saic-border)] px-5 py-3 text-[.68rem] text-[var(--saic-ink-muted)]">
                  The service returns the 100 most recent sessions. Search and date refine this
                  loaded set.
                </p>
              </div>

              <aside
                aria-label="Attendance session details"
                aria-busy={detailLoading}
                className="min-w-0 bg-[#fffefa]"
              >
                {detailLoading ? (
                  <div className="space-y-4 p-5">
                    <div className="h-20 animate-pulse rounded-2xl bg-[var(--saic-surface-subtle)]" />
                    <LoadingSkeleton rows={4} />
                  </div>
                ) : !selectedDetail ? (
                  <div className="flex min-h-[360px] flex-col items-center justify-center px-7 py-12 text-center">
                    <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[var(--saic-sage-soft)] text-[var(--saic-sage-dark)]">
                      <Eye className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-[var(--saic-brown)]">
                      Session details
                    </h3>
                    <p className="mt-1 max-w-xs text-xs leading-5 text-[var(--saic-ink-muted)]">
                      Choose a session to review individual student records and make a
                      permission-controlled audited correction.
                    </p>
                  </div>
                ) : (
                  <div className="saic-detail-enter space-y-4 p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[.63rem] font-bold uppercase tracking-[.17em] text-[var(--saic-sage-dark)]">
                          Session review
                        </p>
                        <h3 className="mt-1 text-lg font-semibold tracking-tight text-[var(--saic-brown)]">
                          {selectedDetail.subjectOffering.subject.code}{' '}
                          <span className="font-normal">
                            · {selectedDetail.sessionDate.slice(0, 10)}
                          </span>
                        </h3>
                        <p className="mt-1 text-xs text-[var(--saic-ink-muted)]">
                          Section {selectedDetail.subjectOffering.section.name} · Submitted by{' '}
                          {selectedDetail.teacherProfile.user.fullName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedDetail(null)}
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[var(--saic-ink-muted)] hover:bg-[var(--saic-surface-subtle)]"
                        aria-label="Close session details"
                      >
                        ×
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <StatusPill
                        status="PRESENT"
                        count={
                          selectedDetail.records.filter(
                            (record) =>
                              (editStatuses[record.studentProfileId] ?? record.status) ===
                              'PRESENT',
                          ).length
                        }
                      />
                      <StatusPill
                        status="LATE"
                        count={
                          selectedDetail.records.filter(
                            (record) =>
                              (editStatuses[record.studentProfileId] ?? record.status) === 'LATE',
                          ).length
                        }
                      />
                      <StatusPill
                        status="ABSENT"
                        count={
                          selectedDetail.records.filter(
                            (record) =>
                              (editStatuses[record.studentProfileId] ?? record.status) === 'ABSENT',
                          ).length
                        }
                      />
                      <StatusPill
                        status="EXCUSED"
                        count={
                          selectedDetail.records.filter(
                            (record) =>
                              (editStatuses[record.studentProfileId] ?? record.status) ===
                              'EXCUSED',
                          ).length
                        }
                      />
                    </div>
                    {selectedDetail.notes && (
                      <p className="rounded-xl border border-[var(--saic-border)] bg-white p-3 text-xs leading-5 text-[var(--saic-ink-muted)]">
                        <span className="font-semibold text-[var(--saic-brown)]">
                          Session note ·{' '}
                        </span>
                        {selectedDetail.notes}
                      </p>
                    )}
                    <div className="overflow-hidden rounded-2xl border border-[var(--saic-border)] bg-white">
                      <div className="flex items-center justify-between border-b border-[var(--saic-border)] bg-[var(--saic-surface-muted)] px-3.5 py-2.5">
                        <p className="text-[.65rem] font-bold uppercase tracking-[.12em] text-[var(--saic-ink-muted)]">
                          Student records
                        </p>
                        <span className="text-[.67rem] font-semibold text-[var(--saic-ink-muted)]">
                          {selectedDetail.records.length} records
                        </span>
                      </div>
                      <ul
                        className="max-h-[min(34vh,360px)] divide-y divide-[var(--saic-border)] overflow-y-auto px-3.5"
                        aria-label="Attendance student records"
                      >
                        {selectedDetail.records.map((record) => (
                          <li
                            key={record.id}
                            className="flex min-w-0 items-center justify-between gap-3 py-3"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <div
                                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--saic-surface-subtle)] text-[.68rem] font-bold text-[var(--saic-brown)]"
                                aria-hidden="true"
                              >
                                {record.studentProfile.user.fullName
                                  .split(/\s+/)
                                  .slice(0, 2)
                                  .map((part) => part[0])
                                  .join('')
                                  .toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-[var(--saic-brown)]">
                                  {record.studentProfile.user.fullName}
                                </p>
                                <p className="mt-0.5 truncate text-[.67rem] text-[var(--saic-ink-muted)]">
                                  {record.studentProfile.studentIdNumber}
                                  {record.remarks ? ` · ${record.remarks}` : ''}
                                </p>
                              </div>
                            </div>
                            <label className="shrink-0">
                              <span className="sr-only">
                                Status for {record.studentProfile.studentIdNumber}
                              </span>
                              <select
                                aria-label={`Status for ${record.studentProfile.studentIdNumber}`}
                                value={editStatuses[record.studentProfileId] ?? record.status}
                                onChange={(event) =>
                                  setEditStatuses((previous) => ({
                                    ...previous,
                                    [record.studentProfileId]: event.target
                                      .value as AttendanceStatus,
                                  }))
                                }
                                className="min-h-10 max-w-[112px] rounded-xl border bg-white px-2 text-[.65rem] font-semibold text-[var(--saic-brown)]"
                              >
                                <option value="PRESENT">Present</option>
                                <option value="LATE">Late</option>
                                <option value="ABSENT">Absent</option>
                                <option value="EXCUSED">Excused</option>
                              </select>
                            </label>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <label
                        htmlFor="correction-reason"
                        className="block text-xs font-semibold text-[var(--saic-brown)]"
                      >
                        Correction audit reason{' '}
                        <span className="font-normal text-[var(--saic-ink-muted)]">· required</span>
                      </label>
                      <textarea
                        id="correction-reason"
                        rows={3}
                        value={correctionReason}
                        onChange={(event) => setCorrectionReason(event.target.value)}
                        placeholder="Explain why this session requires a correction…"
                        className="mt-1.5 block w-full resize-y rounded-xl border bg-white px-3 py-2.5 text-xs leading-5 text-[var(--saic-brown)] placeholder:text-slate-400"
                      />
                      <p className="mt-1 text-[.65rem] text-[var(--saic-ink-muted)]">
                        At least 5 characters. The reason is included in the audit record.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy || correctionReason.trim().length < 5}
                      onClick={requestCorrection}
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--saic-sage-dark)] px-4 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(101,120,61,.18)] hover:bg-[#566833] active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Save audited correction
                    </button>
                  </div>
                )}
              </aside>
            </div>
          )}
        </section>

        <ConfirmDialog
          open={confirmOpen}
          busy={busy}
          title="Confirm Attendance Correction"
          message="This will update the submitted attendance records and write an audit log entry. Continue?"
          confirmLabel={busy ? 'Saving correction…' : 'Confirm Correction'}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => void submitCorrection()}
        />
      </main>
    </AdminShell>
  );
}
