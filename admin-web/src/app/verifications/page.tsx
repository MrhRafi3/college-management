'use client';

import { AlertTriangle, CheckCircle2, ClipboardCheck, Eye, XCircle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import {
  ConfirmDialog,
  ErrorBanner,
  LoadingSkeleton,
  PageHeader,
  SearchFilterBar,
  StatusBadge,
} from '@/components/ui/admin-ui';
import {
  proxyFetch,
  toProxyAssetUrl,
  type VerificationDetail,
  type VerificationListItem,
} from '@/lib/proxy-client';

const STATUS_FILTERS = [
  { label: 'All Requests', value: '' },
  { label: 'Pending', value: 'PENDING_VERIFICATION' },
  { label: 'Under Review', value: 'UNDER_REVIEW' },
  { label: 'Verified', value: 'VERIFIED' },
  { label: 'Rejected', value: 'REJECTED' },
] as const;

export default function VerificationsPage() {
  const [statusFilter, setStatusFilter] = useState<string>('PENDING_VERIFICATION');
  const [searchQuery, setSearchQuery] = useState('');
  const [items, setItems] = useState<VerificationListItem[]>([]);
  const [selectedDetail, setSelectedDetail] = useState<VerificationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState(false);
  const [reviewNotes, setReviewNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [banner, setBanner] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<'approve' | 'reject' | null>(null);

  const loadList = useCallback(async (filter: string) => {
    setLoading(true);
    const query = filter ? `?status=${encodeURIComponent(filter)}` : '';
    const res = await proxyFetch<VerificationListItem[]>(`admin/verifications${query}`);
    if (res.success) {
      setItems(res.data);
    } else {
      setBanner({ kind: 'error', text: res.error.message });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    const query = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
    void proxyFetch<VerificationListItem[]>(`admin/verifications${query}`).then((res) => {
      if (!active) return;
      if (res.success) {
        setItems(res.data);
      } else {
        setBanner({ kind: 'error', text: res.error.message });
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [statusFilter]);

  async function inspectRequest(requestId: string) {
    setBanner(null);
    const res = await proxyFetch<VerificationDetail>(`admin/verifications/${requestId}`);
    if (res.success) {
      setSelectedDetail(res.data);
      setReviewNotes(res.data.reviewNotes ?? '');
      setRejectionReason('');
    } else {
      setBanner({ kind: 'error', text: res.error.message });
    }
  }

  function requestAction(kind: 'under-review' | 'approve' | 'reject') {
    if (!selectedDetail) return;
    setBanner(null);

    if (kind === 'reject' && rejectionReason.trim().length < 5) {
      setBanner({
        kind: 'error',
        text: 'Please provide a rejection reason of at least 5 characters.',
      });
      return;
    }

    if (kind === 'under-review') {
      void executeAction('under-review');
      return;
    }

    setPendingConfirm(kind);
  }

  async function executeAction(kind: 'under-review' | 'approve' | 'reject') {
    if (!selectedDetail) return;
    setBusyAction(true);
    const body =
      kind === 'reject'
        ? JSON.stringify({
            rejectionReason: rejectionReason.trim(),
            reviewNotes: reviewNotes.trim() || undefined,
          })
        : kind === 'approve'
          ? JSON.stringify({ reviewNotes: reviewNotes.trim() || undefined })
          : undefined;

    const res = await proxyFetch<{ status: string }>(
      `admin/verifications/${selectedDetail.id}/${kind}`,
      { method: 'POST', body },
    );

    setBusyAction(false);
    setPendingConfirm(null);
    if (!res.success) {
      setBanner({ kind: 'error', text: res.error.message });
      return;
    }

    setBanner({
      kind: 'success',
      text: `Verification request updated (${res.data.status}).`,
    });
    await loadList(statusFilter);
    await inspectRequest(selectedDetail.id);
  }

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.student.fullName.toLowerCase().includes(q) ||
        item.student.email.toLowerCase().includes(q) ||
        item.submittedStudentIdNumber.toLowerCase().includes(q),
    );
  }, [items, searchQuery]);

  const imageUrl = useMemo(
    () => toProxyAssetUrl(selectedDetail?.collegeIdSignedUrl),
    [selectedDetail?.collegeIdSignedUrl],
  );

  return (
    <AdminShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <PageHeader
          breadcrumbs={[{ label: 'Overview', href: '/' }, { label: 'Verification Queue' }]}
          icon={<ClipboardCheck className="h-6 w-6 text-slate-700" aria-hidden="true" />}
          title="Student Verification Queue"
          description="Review submitted College ID cards, check duplicate Student ID flags, and approve or reject accounts transactionally."
          actions={
            <div className="flex flex-wrap gap-2">
              {STATUS_FILTERS.map((f) => (
                <button
                  key={f.label}
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    setStatusFilter(f.value);
                    setSelectedDetail(null);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                    statusFilter === f.value
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          }
        />

        <SearchFilterBar
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Filter submissions by student name, email, or ID..."
        />

        {banner && <ErrorBanner kind={banner.kind} message={banner.text} />}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] lg:col-span-7">
            <div className="border-b border-[var(--saic-border)] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900">
                Submissions ({filteredItems.length})
              </h2>
            </div>

            {loading ? (
              <LoadingSkeleton rows={4} />
            ) : filteredItems.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">No verification requests in this filter.</p>
            ) : (
              <ul className="divide-y divide-slate-200">
                {filteredItems.map((item) => (
                  <li
                    key={item.id}
                    className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${
                      selectedDetail?.id === item.id ? 'bg-slate-50' : ''
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {item.student.fullName}
                        </p>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                          ID: {item.submittedStudentIdNumber}
                        </span>
                        <StatusBadge status={`${item.status} (#${item.attemptNumber})`} />
                        {item.hasDuplicateConflict && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                            Duplicate ID Conflict
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600">
                        {item.student.email} • {item.student.program.code} /{' '}
                        {item.student.department.code} • Batch {item.student.batch.code} (
                        {item.student.section.name})
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void inspectRequest(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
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
                Select a verification submission to inspect College ID evidence and take action.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      {selectedDetail.student.fullName}
                    </h2>
                    <p className="text-xs text-slate-600">
                      Student ID: {selectedDetail.submittedStudentIdNumber} • Attempt #
                      {selectedDetail.attemptNumber}
                    </p>
                  </div>
                  <StatusBadge status={selectedDetail.status} />
                </div>

                <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-100 p-2">
                  {imageUrl ? (
                    // Authenticated download fetched through same-origin BFF proxy.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imageUrl}
                      alt={`College ID card for ${selectedDetail.student.fullName}`}
                      className="max-h-64 w-full rounded object-contain"
                    />
                  ) : (
                    <p className="p-4 text-xs text-slate-500">No private image URL available.</p>
                  )}
                </div>

                {selectedDetail.rejectionReason && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                    Previous rejection reason: {selectedDetail.rejectionReason}
                  </p>
                )}

                <div>
                  <label
                    htmlFor="review-notes"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Review Notes (optional)
                  </label>
                  <textarea
                    id="review-notes"
                    rows={2}
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label
                    htmlFor="rejection-reason"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Rejection Reason (required to reject)
                  </label>
                  <textarea
                    id="rejection-reason"
                    rows={2}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="e.g., College ID card image is blurry or Student ID does not match card"
                    className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
                  />
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  {selectedDetail.status === 'PENDING_VERIFICATION' && (
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => requestAction('under-review')}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                    >
                      Mark Under Review
                    </button>
                  )}

                  {selectedDetail.status !== 'VERIFIED' && (
                    <>
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => requestAction('approve')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>Approve Student</span>
                      </button>

                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => requestAction('reject')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3 py-2 text-xs font-medium text-white hover:bg-red-800 disabled:opacity-60"
                      >
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        <span>Reject Submission</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>

        <ConfirmDialog
          open={pendingConfirm !== null}
          busy={busyAction}
          title={
            pendingConfirm === 'approve'
              ? 'Confirm Student Verification'
              : 'Confirm Verification Rejection'
          }
          message={
            pendingConfirm === 'approve'
              ? `Approve ${selectedDetail?.student.fullName ?? 'student'} (ID: ${selectedDetail?.submittedStudentIdNumber ?? ''}) and grant verified academic portal access?`
              : `Reject ${selectedDetail?.student.fullName ?? 'student'}'s verification request with reason: "${rejectionReason.trim()}"?`
          }
          confirmLabel={pendingConfirm === 'approve' ? 'Confirm Approval' : 'Confirm Rejection'}
          confirmTone={pendingConfirm === 'reject' ? 'danger' : 'primary'}
          onCancel={() => setPendingConfirm(null)}
          onConfirm={() => {
            if (pendingConfirm) {
              void executeAction(pendingConfirm);
            }
          }}
        />
      </div>
    </AdminShell>
  );
}
