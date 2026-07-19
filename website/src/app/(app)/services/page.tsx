'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useServices } from '@/hooks/useCustomerData';
import { Card, Loading, ErrorView, EmptyState } from '@/components/ui';

export default function ServicesPage() {
  const { data, isLoading, error, refetch } = useServices();
  const [category, setCategory] = useState('');

  // Categories that actually have services (derived — no extra request).
  const categories = useMemo(() => {
    const map = new Map<number, string>();
    (data?.items ?? []).forEach((s) => s.category && map.set(s.category.id, s.category.name));
    return [...map.entries()].map(([id, name]) => ({ id, name }));
  }, [data]);

  const items = (data?.items ?? []).filter((s) => !category || String(s.category?.id) === category);

  if (isLoading) return <Loading />;
  if (error) return <ErrorView onRetry={refetch} />;

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold">Browse services</h1>

      <div className="mb-4 flex flex-wrap gap-2">
        <button
          onClick={() => setCategory('')}
          className={`rounded-full border px-3 py-1 text-sm ${category === '' ? 'border-brand bg-brand text-white' : 'border-gray-300 bg-white text-gray-700'}`}
        >
          All
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setCategory(String(c.id))}
            className={`rounded-full border px-3 py-1 text-sm ${String(c.id) === category ? 'border-brand bg-brand text-white' : 'border-gray-300 bg-white text-gray-700'}`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {items.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((s) => (
            <Link key={s.id} href={`/services/${s.id}`}>
              <Card className="p-4 transition hover:shadow-md">
                <div className="font-medium">{s.name}</div>
                <div className="mt-1 text-sm text-gray-500">
                  {s.category?.name} · ${s.price} · {s.durationMinutes} min
                </div>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState message="No services in this category" />
      )}
    </div>
  );
}
