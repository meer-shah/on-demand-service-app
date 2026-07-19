'use client';

import { useState } from 'react';
import { useBookings, useUpdateBookingStatus } from '@/hooks/useAdminData';
import { DataTable, type Column } from '@/components/shared/DataTable';
import { PageHeader, StatusBadge } from '@/components/shared/widgets';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Select, Field } from '@/components/ui/Input';
import { LoadingState, ErrorState, EmptyState } from '@/components/ui/states';
import type { Booking } from '@/lib/types';

// Mirror of the backend state machine (booking-rules) for the override UI.
const NEXT: Record<string, string[]> = {
  PENDING: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
  ACCEPTED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  REJECTED: [],
  COMPLETED: [],
  CANCELLED: [],
};

const ALL_STATUSES = ['', 'PENDING', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'CANCELLED'];

export default function BookingsPage() {
  const { data, isLoading, error, refetch } = useBookings();
  const updateStatus = useUpdateBookingStatus();
  const [statusFilter, setStatusFilter] = useState('');
  const [editing, setEditing] = useState<Booking | null>(null);
  const [nextStatus, setNextStatus] = useState('');
  const [formError, setFormError] = useState('');

  const items = (data?.items ?? []).filter((b) => !statusFilter || b.status === statusFilter);

  function openOverride(b: Booking) {
    setEditing(b);
    setNextStatus(NEXT[b.status][0] ?? '');
    setFormError('');
  }

  async function applyOverride() {
    if (!editing || !nextStatus) return;
    setFormError('');
    try {
      await updateStatus.mutateAsync({ id: editing.id, status: nextStatus });
      setEditing(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed');
    }
  }

  const fmt = (d: string) => new Date(d).toLocaleString();
  const columns: Column<Booking>[] = [
    { header: 'ID', render: (b) => `#${b.id}` },
    { header: 'Service', render: (b) => b.service.name },
    { header: 'Customer', render: (b) => b.customer.name },
    { header: 'Provider', render: (b) => b.provider.name },
    { header: 'Scheduled', render: (b) => fmt(b.scheduledAt) },
    { header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
    {
      header: '',
      render: (b) =>
        NEXT[b.status].length ? (
          <Button variant="secondary" onClick={() => openOverride(b)}>Change status</Button>
        ) : (
          <span className="text-xs text-gray-400">final</span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Bookings"
        action={
          <div className="w-48">
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>{s ? s.replace('_', ' ') : 'All statuses'}</option>
              ))}
            </Select>
          </div>
        }
      />
      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState onRetry={refetch} />
      ) : items.length ? (
        <DataTable columns={columns} data={items} rowKey={(b) => b.id} />
      ) : (
        <EmptyState message={statusFilter ? 'No bookings with that status' : 'No bookings yet'} />
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={`Change status — booking #${editing?.id}`}>
        <Field label="New status">
          <Select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)}>
            {editing &&
              NEXT[editing.status].map((s) => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
          </Select>
        </Field>
        {formError && <p className="mb-3 text-sm text-red-600">{formError}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
          <Button onClick={applyOverride} disabled={updateStatus.isPending}>Apply</Button>
        </div>
      </Modal>
    </div>
  );
}
