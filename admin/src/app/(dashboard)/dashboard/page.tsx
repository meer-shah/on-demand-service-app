'use client';

import { useDashboard } from '@/hooks/useAdminData';
import { PageHeader, StatCard } from '@/components/shared/widgets';
import { LoadingState, ErrorState } from '@/components/ui/states';

const STATUSES = ['PENDING', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'CANCELLED'];

export default function DashboardPage() {
  const { data, isLoading, error, refetch } = useDashboard();

  if (isLoading) return <LoadingState />;
  if (error || !data) return <ErrorState onRetry={refetch} />;

  return (
    <div>
      <PageHeader title="Dashboard" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard label="Total users" value={data.userCount} />
        <StatCard label="Total bookings" value={data.bookingCount} />
      </div>

      <h2 className="mb-3 mt-8 text-lg font-medium">Bookings by status</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {STATUSES.map((s) => (
          <StatCard key={s} label={s.replace('_', ' ')} value={data.bookingsByStatus[s] ?? 0} />
        ))}
      </div>
    </div>
  );
}
