'use client';

import { useBookings, useCancelBooking } from '@/hooks/useCustomerData';
import { Card, Button, StatusBadge, Loading, ErrorView, EmptyState } from '@/components/ui';

export default function BookingsPage() {
  const { data, isLoading, error, refetch } = useBookings();
  const cancel = useCancelBooking();

  if (isLoading) return <Loading />;
  if (error) return <ErrorView onRetry={refetch} />;
  if (!data?.items.length) return <EmptyState message="No bookings yet — browse services to book" />;

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold">My bookings</h1>
      <div className="grid gap-3">
        {data.items.map((b) => (
          <Card key={b.id} className="p-4">
            <div className="flex items-center justify-between">
              <div className="font-medium">{b.service.name}</div>
              <StatusBadge status={b.status} />
            </div>
            <div className="mt-1 text-sm text-gray-500">with {b.provider.name}</div>
            <div className="text-sm text-gray-500">{new Date(b.scheduledAt).toLocaleString()}</div>
            {b.address && <div className="text-sm text-gray-500">{b.address}</div>}
            {(b.status === 'PENDING' || b.status === 'ACCEPTED') && (
              <div className="mt-3">
                <Button
                  variant="danger"
                  onClick={() => {
                    if (confirm(`Cancel your "${b.service.name}" booking?`)) cancel.mutate(b.id);
                  }}
                >
                  Cancel booking
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
