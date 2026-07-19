'use client';

import { useState } from 'react';
import { useCategories, useCategoryMutations } from '@/hooks/useAdminData';
import { DataTable, type Column } from '@/components/shared/DataTable';
import { PageHeader } from '@/components/shared/widgets';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input, Field } from '@/components/ui/Input';
import { LoadingState, ErrorState, EmptyState } from '@/components/ui/states';
import type { Category } from '@/lib/types';

export default function CategoriesPage() {
  const { data, isLoading, error, refetch } = useCategories();
  const { create, update, remove } = useCategoryMutations();
  const [editing, setEditing] = useState<Category | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [toDelete, setToDelete] = useState<Category | null>(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [formError, setFormError] = useState('');

  function openCreate() {
    setEditing(null);
    setForm({ name: '', description: '' });
    setFormError('');
    setShowForm(true);
  }
  function openEdit(c: Category) {
    setEditing(c);
    setForm({ name: c.name, description: c.description ?? '' });
    setFormError('');
    setShowForm(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    try {
      const body = { name: form.name, description: form.description || undefined };
      if (editing) await update.mutateAsync({ id: editing.id, ...body });
      else await create.mutateAsync(body);
      setShowForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed');
    }
  }

  const columns: Column<Category>[] = [
    { header: 'Name', render: (c) => c.name },
    { header: 'Description', render: (c) => c.description ?? '—' },
    { header: 'Status', render: (c) => <Badge color={c.isActive ? 'green' : 'gray'}>{c.isActive ? 'Active' : 'Inactive'}</Badge> },
    {
      header: '',
      render: (c) => (
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => openEdit(c)}>Edit</Button>
          {c.isActive ? (
            <Button variant="danger" onClick={() => setToDelete(c)}>Delete</Button>
          ) : (
            <Button variant="secondary" onClick={() => update.mutate({ id: c.id, isActive: true })}>Reactivate</Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title="Categories" action={<Button onClick={openCreate}>New category</Button>} />
      {isLoading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState onRetry={refetch} />
      ) : data && data.items.length ? (
        <DataTable columns={columns} data={data.items} rowKey={(c) => c.id} />
      ) : (
        <EmptyState message="No categories yet" />
      )}

      <Modal open={showForm} onClose={() => setShowForm(false)} title={editing ? 'Edit category' : 'New category'}>
        <form onSubmit={submit}>
          <Field label="Name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
          <Field label="Description"><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          {formError && <p className="mb-3 text-sm text-red-600">{formError}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button type="submit" disabled={create.isPending || update.isPending}>Save</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete category"
        message={`Deactivate "${toDelete?.name}"? It will be hidden but existing services/bookings are preserved.`}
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
