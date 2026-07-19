import type { ReactNode } from 'react';
import { Card } from '../ui/Card';
import { Badge, type BadgeColor } from '../ui/Badge';

export function StatCard({ label, value }: { label: string; value: ReactNode }) {
  return (
    <Card className="p-5">
      <div className="text-sm text-gray-500">{label}</div>
      <div className="mt-1 text-3xl font-semibold">{value}</div>
    </Card>
  );
}

export function PageHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex items-center justify-between">
      <h1 className="text-2xl font-semibold">{title}</h1>
      {action}
    </div>
  );
}

// Booking status → colour. One source of truth reused across every table/detail.
const statusColor: Record<string, BadgeColor> = {
  PENDING: 'yellow',
  ACCEPTED: 'blue',
  IN_PROGRESS: 'purple',
  COMPLETED: 'green',
  REJECTED: 'red',
  CANCELLED: 'gray',
};

export function StatusBadge({ status }: { status: string }) {
  return <Badge color={statusColor[status] ?? 'gray'}>{status.replace('_', ' ')}</Badge>;
}
