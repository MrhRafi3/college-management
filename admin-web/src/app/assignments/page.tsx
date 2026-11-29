'use client';

import { ClipboardList, Download, FolderOpen } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  PageHeader,
  StatusBadge,
} from '@/components/ui/admin-ui';
import {
  proxyFetch,
  toProxyAssetUrl,
  type AdminAssignmentItem,
  type StudyMaterialItem,
} from '@/lib/proxy-client';

export default function AssignmentsPage() {
  const [assignments, setAssignments] = useState<AdminAssignmentItem[]>([]);
  const [materials, setMaterials] = useState<StudyMaterialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([
      proxyFetch<AdminAssignmentItem[]>('admin/assignments'),
      proxyFetch<StudyMaterialItem[]>('admin/materials'),
    ]).then(([aRes, mRes]) => {
      if (!active) return;
      if (aRes.success) setAssignments(aRes.data);
      else setBanner(aRes.error.message);
      if (mRes.success) setMaterials(mRes.data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  async function openMaterialDownload(materialId: string) {
    setBanner(null);
    const res = await proxyFetch<{ downloadUrl: string }>(`materials/${materialId}/download`);
    if (!res.success) {
      setBanner(res.error.message);
      return;
    }
    const url = toProxyAssetUrl(res.data.downloadUrl);
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }

  return (
    <AdminShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <PageHeader
          breadcrumbs={[{ label: 'Overview', href: '/' }, { label: 'Assignments & Materials' }]}
          icon={<ClipboardList className="h-6 w-6 text-slate-700" aria-hidden="true" />}
          title="Assignments & Study Materials Oversight"
          description="Read-only institutional oversight of faculty assignments, submission counts, and uploaded study resources."
        />

        {banner && <ErrorBanner message={banner} />}

        {loading ? (
          <LoadingSkeleton rows={5} />
        ) : (
          <div className="space-y-6">
            <section className="rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-5">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
                <span>Faculty Assignments ({assignments.length})</span>
              </h2>
              {assignments.length === 0 ? (
                <EmptyState
                  title="No Assignments Created Yet"
                  description="Assignments created by teachers for assigned offerings will appear here."
                />
              ) : (
                <ul className="divide-y divide-slate-200 text-xs">
                  {assignments.map((a) => (
                    <li
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {a.title} ({a.subjectOffering.subject.code} • Sec{' '}
                          {a.subjectOffering.section.code})
                        </p>
                        <p className="text-slate-600">
                          Teacher: {a.teacherProfile.user.fullName} • Max Marks: {a.maxMarks} • Due:{' '}
                          {new Date(a.dueAtUtc).toLocaleString(undefined, {
                            timeZone: 'Asia/Dhaka',
                          })}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">
                          Submissions: {a._count?.submissions ?? 0}
                        </span>
                        <StatusBadge status={a.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-5">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <FolderOpen className="h-4 w-4" aria-hidden="true" />
                <span>Uploaded Study Materials ({materials.length})</span>
              </h2>
              {materials.length === 0 ? (
                <EmptyState
                  title="No Study Materials Uploaded Yet"
                  description="Course PDFs and documents uploaded by teachers will appear here with metadata only."
                />
              ) : (
                <ul className="divide-y divide-slate-200 text-xs">
                  {materials.map((m) => (
                    <li
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {m.title} ({m.subject.code} • Sec {m.section.code})
                        </p>
                        <p className="text-slate-600">
                          File: {m.originalFilename} ({Math.max(1, Math.round(m.sizeBytes / 1024))}{' '}
                          KB) • By {m.uploadedByUser.fullName}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={m.status} />
                        <button
                          type="button"
                          onClick={() => void openMaterialDownload(m.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Download</span>
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
