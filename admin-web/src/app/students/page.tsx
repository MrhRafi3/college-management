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

  const [data, setData] = useState<AdminStudentsResponse | null>(null);
  const [departments, setDepartments] = useState<AcademicOverviewPayload['departments']>([]);
  const [selected, setSelected] = useState<AdminStudentListItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void proxyFetch<AcademicOverviewPayload>('admin/academics/overview').then((res) => {
      if (active && res.success) {
        setDepartments(res.data.departments);
      }
    });
    return () => {
      active = false;
    };
  }, []);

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
        setErrorMessage(res.error.message);
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [appliedSearch, statusFilter, departmentFilter, page]);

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
            setLoading(true);
            setPage(1);
            setAppliedSearch(searchInput);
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
          </SearchFilterBar>
        </form>

        {errorMessage && <ErrorBanner message={errorMessage} />}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="overflow-hidden rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] lg:col-span-8">
            <div className="border-b border-[var(--saic-border)] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900">
                Students ({data?.pagination.total ?? 0})
              </h2>
            </div>

            {loading ? (
              <LoadingSkeleton rows={5} />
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
                              onClick={() => setSelected(student)}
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
                  onPageChange={setPage}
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
              </div>
            )}
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
