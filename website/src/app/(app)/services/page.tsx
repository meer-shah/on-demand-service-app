'use client';

import Link from 'next/link';
import { useServices } from '@/hooks/useCustomerData';
import { Card, Loading, ErrorView, EmptyState } from '@/components/ui';

export default function ServicesPage() {
  const { data, isLoading, error, refetch } = useServices();

  if (isLoading) return <Loading />;
  if (error) return <ErrorView onRetry={refetch} />;
  if (!data?.items.length) return <EmptyState message="No services available" />;

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold">Browse services</h1>
      <div className="grid gap-3 sm:grid-cols-2">
        {data.items.map((s) => (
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
    </div>
  );
}
