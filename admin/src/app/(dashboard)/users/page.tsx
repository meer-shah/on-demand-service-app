'use client';

import { useState } from 'react';
import { useUsers, useCreateUser, useSetUserActive, useBookings } from '@/hooks/useAdminData';
import { DataTable, type Column } from '@/components/shared/DataTable';
import { PageHeader, StatusBadge } from '@/components/shared/widgets';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input, Field, Select } from '@/components/ui/Input';
import { LoadingState, ErrorState, EmptyState } from '@/components/ui/states';
import { getUser } from '@/lib/auth';
import type { User } from '@/lib/types';

const emptyForm = { name: '', email: '', password: '', phone: '', role: 'PROVIDER' };

export default function UsersPage() {
  const { data, isLoading, error, refetch } = useUsers();
  const bookings = useBookings();
  const createUser = useCreateUser();
  const setActive = useSetUserActive();
  const [showCreate, setShowCreate] = useState(false);
  const [toToggle, setToToggle] = useState<User | null>(null);
  const [viewing, setViewing] = useState<User | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const currentUserId = getUser()?.id;

  const userBookings = viewing
    ? (bookings.data?.items ?? []).filter((b) => b.customer.id === viewing.id || b.provider.id === viewing.id)
    : [];

  async function submitCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    try {
      await createUser.mutateAsync(form);
      setShowCreate(false);
      setForm(emptyForm);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create user');
    }
  }

  const roleColor = (r: string) => (r === 'ADMIN' ? 'purple' : r === 'PROVIDER' ? 'blue' : 'gray');
  const columns: Column<User>[] = [
    { header: 'Name', render: (u) => u.name },
    { header: 'Email', render: (u) => u.email },
    { header: 'Phone', render: (u) => u.phone },
    { header: 'Role', render: (u) => <Badge color={roleColor(u.role)}>{u.role}</Badge> },
    { header: 'Status', render: (u) => <Badge color={u.isActive ? 'green' : 'red'}>{u.isActive ? 'Active' : 'Inactive'}</Badge> },
    {
      header: '',
      render: (u) => (
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setViewing(u)}>View</Button>
          {u.id === currentUserId ? (
            <span className="px-3 py-2 text-xs text-gray-400">you</span>
          ) : (
            <Button variant="secondary" onClick={() => setToToggle(u)}>{u.isActive ? 'Deactivate' : 'Reactivate'}</Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title="Users" action={<Button onClick={() => setShowCreate(true)}>New user</Button>} />
      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState onRetry={refetch} />
      ) : data && data.items.length ? (
        <DataTable columns={columns} data={data.items} rowKey={(u) => u.id} />
      ) : (
        <EmptyState message="No users yet" />
      )}

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create user">
        <form onSubmit={submitCreate}>
          <Field label="Name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
          <Field label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></Field>
          <Field label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required /></Field>
          <Field label="Password"><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></Field>
          <Field label="Role">
            <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="CUSTOMER">Customer</option>
              <option value="PROVIDER">Provider</option>
              <option value="ADMIN">Admin</option>
            </Select>
          </Field>
          {formError && <p className="mb-3 text-sm text-red-600">{formError}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button type="submit" disabled={createUser.isPending}>Create</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.name ?? 'User'}>
        {viewing && (
          <div>
            <p className="text-sm text-gray-600">{viewing.email} · {viewing.phone}</p>
            <p className="mt-1 mb-4 text-sm">
              <Badge color={roleColor(viewing.role)}>{viewing.role}</Badge>{' '}
              <Badge color={viewing.isActive ? 'green' : 'red'}>{viewing.isActive ? 'Active' : 'Inactive'}</Badge>
            </p>
            <h3 className="mb-2 text-sm font-medium">Bookings ({userBookings.length})</h3>
            {bookings.isLoading ? (
              <p className="text-sm text-gray-500">Loading…</p>
            ) : userBookings.length ? (
              <div className="max-h-64 space-y-2 overflow-y-auto">
                {userBookings.map((b) => (
                  <div key={b.id} className="flex items-center justify-between rounded border border-gray-200 px-3 py-2 text-sm">
                    <div>
                      <div className="font-medium">{b.service.name}</div>
                      <div className="text-xs text-gray-500">
                        {b.customer.id === viewing.id ? `provider: ${b.provider.name}` : `customer: ${b.customer.name}`} · {new Date(b.scheduledAt).toLocaleDateString()}
                      </div>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No bookings.</p>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!toToggle}
        title={toToggle?.isActive ? 'Deactivate user' : 'Reactivate user'}
        message={`Are you sure you want to ${toToggle?.isActive ? 'deactivate' : 'reactivate'} ${toToggle?.name}?`}
        danger={toToggle?.isActive}
        confirmLabel={toToggle?.isActive ? 'Deactivate' : 'Reactivate'}
        onCancel={() => setToToggle(null)}
        onConfirm={async () => {
          if (toToggle) {
            await setActive.mutateAsync({ id: toToggle.id, isActive: !toToggle.isActive });
            setToToggle(null);
          }
        }}
      />
    </div>
  );
}
