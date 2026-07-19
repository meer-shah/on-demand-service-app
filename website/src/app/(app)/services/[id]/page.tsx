'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useService, useServiceProviders, useCreateBooking } from '@/hooks/useCustomerData';
import { Card, Button, Input, Field, Loading, ErrorView, EmptyState } from '@/components/ui';

export default function ServiceBookPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = Number(params.id);
  const service = useService(id);
  const providers = useServiceProviders(id);
  const create = useCreateBooking();

  const [providerId, setProviderId] = useState<number | null>(null);
  const [when, setWhen] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');

  // For the datetime-local `min` attribute (blocks past dates in the picker).
  const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  async function book(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!providerId) return setError('Please select a provider.');
    if (!when) return setError('Please pick a date & time.');
    if (new Date(when).getTime() <= Date.now()) return setError('Please pick a date & time in the future.');
    try {
      await create.mutateAsync({ serviceId: id, providerId, scheduledAt: new Date(when).toISOString(), address: address || undefined });
      router.push('/bookings');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to book');
    }
  }

  return (
    <div>
      <h1 className="mb-1 text-2xl font-semibold">{service.data?.name ?? 'Service'}</h1>
      {service.data && <p className="mb-4 text-sm text-gray-500">${service.data.price} · {service.data.durationMinutes} min</p>}

      <h2 className="mb-2 font-medium">Choose a provider</h2>
      {providers.isLoading ? (
        <Loading />
      ) : providers.error ? (
        <ErrorView onRetry={providers.refetch} />
      ) : !providers.data?.items.length ? (
        <EmptyState message="No providers offer this service yet" />
      ) : (
        <div className="mb-6 grid gap-2">
          {providers.data.items.map((p) => (
            <Card key={p.id} className={`p-3 ${providerId === p.id ? 'ring-2 ring-brand' : ''}`}>
              <label className="flex cursor-pointer items-center gap-2">
                <input type="radio" name="provider" checked={providerId === p.id} onChange={() => setProviderId(p.id)} />
                <span>{p.name}</span>
              </label>
            </Card>
          ))}
        </div>
      )}

      <form onSubmit={book} className="max-w-sm">
        <Field label="Date & time">
          <Input type="datetime-local" min={nowLocal} value={when} onChange={(e) => setWhen(e.target.value)} />
        </Field>
        <Field label="Address (optional)">
          <Input value={address} onChange={(e) => setAddress(e.target.value)} />
        </Field>
        {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
        <Button type="submit" disabled={create.isPending}>{create.isPending ? 'Booking…' : 'Confirm booking'}</Button>
      </form>
    </div>
  );
}
