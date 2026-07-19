'use client';

import { useState } from 'react';
import { useServices, useServiceMutations, useCategories } from '@/hooks/useAdminData';
import { DataTable, type Column } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/widgets';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input, Field, Select } from '@/components/ui/Input';
import { LoadingState, ErrorState, EmptyState } from '@/components/ui/states';
import type { Service } from '@/lib/types';

const emptyForm = { categoryId: '', name: '', description: '', price: '', durationMinutes: '' };

export default function ServicesPage() {
  const { data, isLoading, error, refetch } = useServices();
  const { data: categories } = useCategories();
  const { create, update, remove } = useServiceMutations();
  const [editing, setEditing] = useState<Service | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [toDelete, setToDelete] = useState<Service | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setFormError('');
    setShowForm(true);
  }
  function openEdit(s: Service) {
    setEditing(s);
    setForm({ categoryId: String(s.categoryId), name: s.name, description: s.description ?? '', price: String(s.price), durationMinutes: String(s.durationMinutes) });
    setFormError('');
    setShowForm(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    try {
      const body = {
        categoryId: Number(form.categoryId),
        name: form.name,
        description: form.description || undefined,
        price: Number(form.price),
        durationMinutes: Number(form.durationMinutes),
      };
      if (editing) await update.mutateAsync({ id: editing.id, ...body });
      else await create.mutateAsync(body);
      setShowForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed');
    }
  }

  const columns: Column<Service>[] = [
    { header: 'Name', render: (s) => s.name },
    { header: 'Category', render: (s) => s.category?.name ?? '—' },
    { header: 'Price', render: (s) => `$${s.price}` },
    { header: 'Duration', render: (s) => `${s.durationMinutes} min` },
    { header: 'Status', render: (s) => <Badge color={s.isActive ? 'green' : 'gray'}>{s.isActive ? 'Active' : 'Inactive'}</Badge> },
    {
      header: '',
      render: (s) => (
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => openEdit(s)}>Edit</Button>
          {s.isActive ? (
            <Button variant="danger" onClick={() => setToDelete(s)}>Delete</Button>
          ) : (
            <Button variant="secondary" onClick={() => update.mutate({ id: s.id, isActive: true })}>Reactivate</Button>
          )}
        </div>
      ),
    },
  ];

  // Only active categories can be assigned to a service.
  const activeCategories = categories?.items.filter((c) => c.isActive) ?? [];
  const noCategories = activeCategories.length === 0;

  return (
    <div>
      <PageHeader title="Services" action={<Button onClick={openCreate} disabled={noCategories}>New service</Button>} />
      {noCategories && <p className="mb-4 text-sm text-yellow-700">Create a category first before adding services.</p>}
      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState onRetry={refetch} />
      ) : data && data.items.length ? (
        <DataTable columns={columns} data={data.items} rowKey={(s) => s.id} />
      ) : (
        <EmptyState message="No services yet" />
      )}

      <Modal open={showForm} onClose={() => setShowForm(false)} title={editing ? 'Edit service' : 'New service'}>
        <form onSubmit={submit}>
          <Field label="Category">
            <Select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} required>
              <option value="">Select…</option>
              {activeCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
          <Field label="Description"><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <Field label="Price ($)"><Input type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required /></Field>
          <Field label="Duration (minutes)"><Input type="number" min="1" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} required /></Field>
          {formError && <p className="mb-3 text-sm text-red-600">{formError}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button type="submit" disabled={create.isPending || update.isPending}>Save</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete service"
        message={`Deactivate "${toDelete?.name}"? It will be hidden from customers but existing bookings are preserved.`}
        danger
        confirmLabel="Delete"
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          if (toDelete) {
            await remove.mutateAsync(toDelete.id);
            setToDelete(null);
          }
        }}
      />
    </div>
  );
}
