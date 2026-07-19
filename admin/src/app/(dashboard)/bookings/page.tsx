'use client';

import { useState } from 'react';
import { useBookings, useUpdateBookingStatus } from '@/hooks/useAdminData';
import { DataTable, type Column } from '@/components/shared/DataTable';
import { PageHeader, StatusBadge } from '@/components/shared/widgets';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Select, Field, Input } from '@/components/ui/Input';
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
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');

  // Local calendar day of the booking (matches the local date inputs — a UTC
  // slice would be off by one near midnight).
  const localDay = (iso: string) => {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const items = (data?.items ?? []).filter((b) => {
    if (statusFilter && b.status !== statusFilter) return false;
    const day = localDay(b.scheduledAt);
    if (fromDate && day < fromDate) return false;
    if (toDate && day > toDate) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!b.customer.name.toLowerCase().includes(q) && !b.provider.name.toLowerCase().includes(q)) return false;
    }
    return true;
  });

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
      <PageHeader title="Bookings" />
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <div className="w-44">
          <label className="mb-1 block text-xs text-gray-500">Status</label>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>{s ? s.replace('_', ' ') : 'All statuses'}</option>
            ))}
          </Select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-500">From</label>
          <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-500">To</label>
          <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </div>
        <div className="min-w-[12rem] flex-1">
          <label className="mb-1 block text-xs text-gray-500">Search customer / provider</label>
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name…" />
        </div>
      </div>
      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState onRetry={refetch} />
      ) : items.length ? (
        <DataTable columns={columns} data={items} rowKey={(b) => b.id} />
      ) : (
        <EmptyState message={statusFilter || fromDate || toDate || search ? 'No bookings match these filters' : 'No bookings yet'} />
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
