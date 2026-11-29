import { AdminShell } from '@/components/admin-shell';
import { DashboardOverview } from '@/components/dashboard-overview';
import { HealthStatusCard } from '@/components/health-status-card';
import { PageHeader } from '@/components/ui/admin-ui';

export default function DashboardPage() {
  return (
    <AdminShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <PageHeader
          breadcrumbs={[{ label: 'Overview' }]}
          title="SAIC CAMPUS — Administration Portal"
          description="Monitor verification queues, student and teacher directories, academic configuration, and system health."
        />
        <DashboardOverview />
        <HealthStatusCard />
      </div>
    </AdminShell>
  );
}
