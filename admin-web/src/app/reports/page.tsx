'use client';

import { BarChart3 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AdminShell, useAdminSession } from '@/components/admin-shell';
import { EmptyState, LoadingSkeleton, PageHeader, StatCard } from '@/components/ui/admin-ui';
import {
  proxyFetch,
  type AcademicOverviewPayload,
  type AdminStudentsResponse,
  type TeacherListItem,
} from '@/lib/proxy-client';

export default function ReportsPage() {
  const { hasPermission } = useAdminSession();
  const [loading, setLoading] = useState(true);
  const [studentSummary, setStudentSummary] = useState<AdminStudentsResponse['summary'] | null>(
    null,
  );
  const [teacherCount, setTeacherCount] = useState<number | null>(null);
  const [academics, setAcademics] = useState<AcademicOverviewPayload | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([
      hasPermission('student.verify')
        ? proxyFetch<AdminStudentsResponse>('admin/students?limit=1')
        : Promise.resolve(null),
      hasPermission('teacher.manage')
        ? proxyFetch<TeacherListItem[]>('admin/teachers')
        : Promise.resolve(null),
      hasPermission('academic.structure.manage')
        ? proxyFetch<AcademicOverviewPayload>('admin/academics/overview')
        : Promise.resolve(null),
    ]).then(([sRes, tRes, aRes]) => {
      if (!active) return;
      if (sRes?.success) setStudentSummary(sRes.data.summary);
      if (tRes?.success) setTeacherCount(tRes.data.length);
      if (aRes?.success) setAcademics(aRes.data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [hasPermission]);

  return (
    <AdminShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <PageHeader
          breadcrumbs={[{ label: 'Overview', href: '/' }, { label: 'Reports' }]}
          icon={<BarChart3 className="h-6 w-6 text-slate-700" aria-hidden="true" />}
          title="Institutional Reports"
          description="Live enrollment and academic structure counts paired with upcoming reporting modules."
        />

        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Verified Students" value={studentSummary?.verified ?? '—'} />
            <StatCard
              label="Pending Verification"
              value={
                studentSummary
                  ? studentSummary.pendingVerification + studentSummary.underReview
                  : '—'
              }
            />
            <StatCard label="Provisioned Teachers" value={teacherCount ?? '—'} />
            <StatCard
              label="Active Subject Offerings"
              value={academics ? academics.offerings.filter((o) => o.isActive).length : '—'}
            />
          </div>
        )}

        <EmptyState
          icon={<BarChart3 className="h-8 w-8" aria-hidden="true" />}
          phaseBadge="Phase 4–6"
          title="Attendance & Academic Analytics Deferred"
          description="Attendance eligibility reports (Phase 4) and term-wise examination result reports (Phase 6) will appear here once their core workflows are implemented."
        />
      </div>
    </AdminShell>
  );
}
