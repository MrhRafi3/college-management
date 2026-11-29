'use client';

import { GraduationCap } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  PageHeader,
  PaginationControls,
  SearchFilterBar,
  StatusBadge,
} from '@/components/ui/admin-ui';
import {
  proxyFetch,
  type AcademicOverviewPayload,
  type AdminStudentListItem,
  type AdminStudentsResponse,
} from '@/lib/proxy-client';

const STATUS_OPTIONS = [
  { label: 'All Statuses', value: '' },
  { label: 'Verified', value: 'VERIFIED' },
  { label: 'Pending Verification', value: 'PENDING_VERIFICATION' },
  { label: 'Under Review', value: 'UNDER_REVIEW' },
  { label: 'Rejected', value: 'REJECTED' },
  { label: 'Suspended', value: 'SUSPENDED' },
  { label: 'Deactivated', value: 'DEACTIVATED' },
] as const;

export default function StudentsPage() {
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [data, setData] = useState<AdminStudentsResponse | null>(null);
  const [overview, setOverview] = useState<AcademicOverviewPayload | null>(null);
  const [departments, setDepartments] = useState<AcademicOverviewPayload['departments']>([]);
  const [selected, setSelected] = useState<AdminStudentListItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [enrollBusy, setEnrollBusy] = useState(false);
  const [enrollBanner, setEnrollBanner] = useState<{
    kind: 'error' | 'success';
    text: string;
  } | null>(null);
  const [enrollProgramId, setEnrollProgramId] = useState('');
  const [enrollDeptId, setEnrollDeptId] = useState('');
  const [enrollSessionId, setEnrollSessionId] = useState('');
  const [enrollTermId, setEnrollTermId] = useState('');
  const [enrollBatchId, setEnrollBatchId] = useState('');
  const [enrollSectionId, setEnrollSectionId] = useState('');

  useEffect(() => {
    let active = true;
    void proxyFetch<AcademicOverviewPayload>('admin/academics/overview').then((res) => {
      if (active && res.success) {
        setOverview(res.data);
        setDepartments(res.data.departments);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  function selectStudent(student: AdminStudentListItem) {
    setSelected(student);
    setEnrollBanner(null);
    setEnrollProgramId(student.program.id);
    setEnrollDeptId(student.department.id);
    setEnrollSessionId(student.session.id);
    setEnrollTermId(student.term.id);
    setEnrollBatchId(student.batch.id);
    setEnrollSectionId(student.section.id);
  }

  async function handleUpdateEnrollment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected) return;
    setEnrollBanner(null);
    setEnrollBusy(true);
    const res = await proxyFetch<{
      program: AdminStudentListItem['program'];
      department: AdminStudentListItem['department'];
      session: AdminStudentListItem['session'];
      term: AdminStudentListItem['term'];
      batch: AdminStudentListItem['batch'];
      section: AdminStudentListItem['section'];
    }>(`admin/students/${selected.profileId}/enrollment`, {
      method: 'PATCH',
      body: JSON.stringify({
        programId: enrollProgramId,
        departmentId: enrollDeptId,
        sessionId: enrollSessionId,
        termId: enrollTermId,
        batchId: enrollBatchId,
        sectionId: enrollSectionId,
      }),
    });
    setEnrollBusy(false);
    if (!res.success) {
      setEnrollBanner({ kind: 'error', text: res.error.message });
      return;
    }
    const updatedStudent: AdminStudentListItem = {
      ...selected,
      program: res.data.program,
      department: res.data.department,
      session: res.data.session,
      term: res.data.term,
      batch: res.data.batch,
      section: res.data.section,
    };
    setSelected(updatedStudent);
    setData((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((item) =>
              item.profileId === selected.profileId ? updatedStudent : item,
            ),
          }
        : prev,
    );
    setEnrollBanner({ kind: 'success', text: 'Student enrollment updated.' });
  }

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', '20');
    if (appliedSearch.trim()) params.set('search', appliedSearch.trim());
    if (statusFilter) params.set('accountStatus', statusFilter);
    if (departmentFilter) params.set('departmentId', departmentFilter);

    void proxyFetch<AdminStudentsResponse>(`admin/students?${params.toString()}`).then((res) => {
      if (!active) return;
      if (res.success) {
        setData(res.data);
        setErrorMessage(null);
      } else {
        setData(null);
        setErrorMessage(res.error.message);
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [appliedSearch, statusFilter, departmentFilter, page, reloadKey]);

  const hasFilters = Boolean(searchInput || appliedSearch || statusFilter || departmentFilter);

  function clearFilters() {
    const shouldReload = Boolean(appliedSearch || statusFilter || departmentFilter || page > 1);
    if (shouldReload) {
      setLoading(true);
      setErrorMessage(null);
    }
    setSearchInput('');
    setAppliedSearch('');
    setStatusFilter('');
    setDepartmentFilter('');
    setPage(1);
  }

  return (
    <AdminShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <PageHeader
          breadcrumbs={[{ label: 'Overview', href: '/' }, { label: 'Student Directory' }]}
          icon={<GraduationCap className="h-6 w-6 text-slate-700" aria-hidden="true" />}
          title="Student Directory"
          description="Search enrolled students, inspect verified academic cohorts, and review verification statuses."
          actions={
            <Link
              href="/verifications"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Open Verification Queue
            </Link>
          }
        />

        {data?.summary && (
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700">
              Total: {data.summary.total}
            </span>
            <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-medium text-emerald-800">
              Verified: {data.summary.verified}
            </span>
            <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 font-medium text-amber-800">
              Pending / Review: {data.summary.pendingVerification + data.summary.underReview}
            </span>
            <span className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 font-medium text-red-800">
              Rejected: {data.summary.rejected}
            </span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const nextSearch = searchInput.trim();
            if (nextSearch === appliedSearch && page === 1) return;
            setLoading(true);
            setErrorMessage(null);
            setPage(1);
            setAppliedSearch(nextSearch);
          }}
        >
          <SearchFilterBar
            searchValue={searchInput}
            onSearchChange={setSearchInput}
            searchPlaceholder="Search by full name, email, or Student ID..."
          >
            <select
              aria-label="Filter by verification status"
              value={statusFilter}
              onChange={(e) => {
                setLoading(true);
                setErrorMessage(null);
                setPage(1);
                setStatusFilter(e.target.value);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by department"
              value={departmentFilter}
              onChange={(e) => {
                setLoading(true);
                setErrorMessage(null);
                setPage(1);
                setDepartmentFilter(e.target.value);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} — {d.name}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              Search
            </button>
            {(hasFilters || page > 1) && (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Clear filters
              </button>
            )}
          </SearchFilterBar>
        </form>

        {errorMessage && <ErrorBanner message={errorMessage} />}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section
            aria-busy={loading}
            className="overflow-hidden rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] lg:col-span-8"
          >
            <div className="border-b border-[var(--saic-border)] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900">
                Students ({data?.pagination.total ?? 0})
              </h2>
            </div>

            {loading ? (
              <LoadingSkeleton rows={5} />
            ) : errorMessage ? (
              <div className="p-5 text-sm text-slate-600">
                <p>Student records could not be loaded.</p>
                <button
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    setErrorMessage(null);
                    setReloadKey((key) => key + 1);
                  }}
                  className="mt-3 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Try again
                </button>
              </div>
            ) : !data || data.items.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={<GraduationCap className="h-8 w-8" aria-hidden="true" />}
                  title="No students match your filters"
                  description="Try clearing the search query or selecting another department or verification status."
                />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
                      <tr>
                        <th className="px-4 py-3">Student</th>
                        <th className="px-4 py-3">Student ID</th>
                        <th className="px-4 py-3">Cohort</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.items.map((student) => (
                        <tr
                          key={student.profileId}
                          className={
                            selected?.profileId === student.profileId
                              ? 'bg-slate-50'
                              : 'hover:bg-slate-50/60'
                          }
                        >
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-900">{student.fullName}</p>
                            <p className="text-xs text-slate-500">{student.email}</p>
                          </td>
                          <td className="px-4 py-3 text-xs font-medium text-slate-800">
                            {student.verifiedStudentIdNumber ?? student.studentIdNumber}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {student.department.code} • {student.batch.code} ({student.section.code}
                            )
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={student.accountStatus} />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => selectStudent(student)}
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                              View Profile
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <PaginationControls
                  page={data.pagination.page}
                  totalPages={data.pagination.totalPages}
                  total={data.pagination.total}
                  onPageChange={(nextPage) => {
                    setLoading(true);
                    setErrorMessage(null);
                    setPage(nextPage);
                  }}
                />
              </>
            )}
          </section>

          <section className="rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-5 lg:col-span-4">
            {!selected ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Select a student record to inspect academic placement and verification status.
              </div>
            ) : (
              <div className="space-y-4 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">{selected.fullName}</h2>
                    <p className="text-xs text-slate-500">{selected.email}</p>
                  </div>
                  <StatusBadge status={selected.accountStatus} />
                </div>

                <dl className="space-y-2 border-t border-slate-200 pt-3 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Student ID</dt>
                    <dd className="font-medium text-slate-900">
                      {selected.verifiedStudentIdNumber ?? selected.studentIdNumber}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Phone</dt>
                    <dd className="font-medium text-slate-900">{selected.phone}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Program</dt>
                    <dd className="font-medium text-slate-900">{selected.program.name}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Department</dt>
                    <dd className="font-medium text-slate-900">{selected.department.name}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Session &amp; Term</dt>
                    <dd className="font-medium text-slate-900">
                      {selected.session.code} • {selected.term.name}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Batch &amp; Section</dt>
                    <dd className="font-medium text-slate-900">
                      {selected.batch.code} ({selected.section.name})
                    </dd>
                  </div>
                </dl>

                {selected.latestVerification && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                    <p className="font-semibold text-slate-800">
                      Latest Verification (Attempt #{selected.latestVerification.attemptNumber})
                    </p>
                    <p className="mt-1 text-slate-600">
                      Status: {selected.latestVerification.status}
                    </p>
                    {selected.latestVerification.rejectionReason && (
                      <p className="mt-1 text-red-700">
                        Reason: {selected.latestVerification.rejectionReason}
                      </p>
                    )}
                    <Link
                      href="/verifications"
                      className="mt-2 inline-block font-medium text-slate-900 underline"
                    >
                      Inspect College ID in Verification Queue
                    </Link>
                  </div>
                )}

                {overview && (
                  <form
                    onSubmit={(e) => void handleUpdateEnrollment(e)}
                    className="space-y-2.5 border-t border-slate-200 pt-3 text-xs"
                  >
                    <h3 className="font-semibold text-slate-900">Manage Enrollment</h3>
                    {enrollBanner && (
                      <ErrorBanner kind={enrollBanner.kind} message={enrollBanner.text} />
                    )}
                    <select
                      aria-label="Enrollment Program"
                      value={enrollProgramId}
                      onChange={(e) => {
                        const nextProg = e.target.value;
                        setEnrollProgramId(nextProg);
                        const firstDept = overview.departments.find(
                          (d) => d.programId === nextProg,
                        );
                        setEnrollDeptId(firstDept?.id ?? '');
                        setEnrollBatchId('');
                        setEnrollSectionId('');
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                    >
                      {overview.programs.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.code} — {p.name}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Enrollment Department"
                      value={enrollDeptId}
                      onChange={(e) => {
                        setEnrollDeptId(e.target.value);
                        setEnrollBatchId('');
                        setEnrollSectionId('');
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                    >
                      <option value="">Select Department</option>
                      {overview.departments
                        .filter((d) => !enrollProgramId || d.programId === enrollProgramId)
                        .map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.code} — {d.name}
                          </option>
                        ))}
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        aria-label="Enrollment Session"
                        value={enrollSessionId}
                        onChange={(e) => {
                          const nextSess = e.target.value;
                          setEnrollSessionId(nextSess);
                          const firstTerm = overview.terms.find((t) => t.sessionId === nextSess);
                          setEnrollTermId(firstTerm?.id ?? '');
                          setEnrollBatchId('');
                          setEnrollSectionId('');
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1.5"
                      >
                        {overview.sessions.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.code}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Enrollment Term"
                        value={enrollTermId}
                        onChange={(e) => setEnrollTermId(e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1.5"
                      >
                        <option value="">Select Term</option>
                        {overview.terms
                          .filter((t) => !enrollSessionId || t.sessionId === enrollSessionId)
                          .map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        aria-label="Enrollment Batch"
                        value={enrollBatchId}
                        onChange={(e) => {
                          setEnrollBatchId(e.target.value);
                          setEnrollSectionId('');
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1.5"
                      >
                        <option value="">Select Batch</option>
                        {overview.batches
                          .filter(
                            (b) =>
                              (!enrollDeptId || b.departmentId === enrollDeptId) &&
                              (!enrollSessionId || b.sessionId === enrollSessionId),
                          )
                          .map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.code}
                            </option>
                          ))}
                      </select>
                      <select
                        aria-label="Enrollment Section"
                        value={enrollSectionId}
                        onChange={(e) => setEnrollSectionId(e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1.5"
                      >
                        <option value="">Select Section</option>
                        {overview.sections
                          .filter((s) => !enrollBatchId || s.batchId === enrollBatchId)
                          .map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                      </select>
                    </div>
                    <button
                      type="submit"
                      disabled={
                        enrollBusy ||
                        !enrollProgramId ||
                        !enrollDeptId ||
                        !enrollSessionId ||
                        !enrollTermId ||
                        !enrollBatchId ||
                        !enrollSectionId
                      }
                      className="w-full rounded-lg bg-slate-900 px-3 py-1.5 font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      {enrollBusy ? 'Saving Enrollment...' : 'Update Enrollment'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
