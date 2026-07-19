import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useBookings, useUpdateBookingStatus } from '../../lib/hooks';
import { Screen, Card, Button, StatusBadge, Loading, EmptyState, ErrorView } from '../../components/ui';
import { colors, spacing } from '../../lib/theme';
import type { BookingStatus } from '../../lib/types';

type Action = { label: string; next: BookingStatus; variant?: 'primary' | 'danger' | 'secondary' };

// Only the currently-valid transition(s) are offered (mirrors booking-rules).
function actionsFor(status: BookingStatus): Action[] {
  switch (status) {
    case 'PENDING':
      return [{ label: 'Accept', next: 'ACCEPTED' }, { label: 'Reject', next: 'REJECTED', variant: 'danger' }];
    case 'ACCEPTED':
      return [{ label: 'Start job', next: 'IN_PROGRESS' }];
    case 'IN_PROGRESS':
      return [{ label: 'Mark complete', next: 'COMPLETED' }];
    default:
      return [];
  }
}

export default function MyJobsScreen() {
  const { data, isLoading, error, refetch } = useBookings();
  const update = useUpdateBookingStatus();

  if (isLoading) return <Screen><Loading /></Screen>;
  if (error) return <Screen><ErrorView onRetry={refetch} /></Screen>;

  return (
    <Screen>
      <FlatList
        contentContainerStyle={{ padding: spacing.lg }}
        data={data?.items ?? []}
        keyExtractor={(b) => String(b.id)}
        onRefresh={refetch}
        refreshing={isLoading}
        ListEmptyComponent={<EmptyState message="No jobs assigned yet" />}
        renderItem={({ item }) => {
          const actions = actionsFor(item.status);
          return (
            <Card>
              <View style={styles.row}>
                <Text style={styles.name}>{item.service.name}</Text>
                <StatusBadge status={item.status} />
              </View>
              <Text style={styles.meta}>Customer: {item.customer.name} · {item.customer.phone}</Text>
              <Text style={styles.meta}>{new Date(item.scheduledAt).toLocaleString()}</Text>
              {item.address ? <Text style={styles.meta}>{item.address}</Text> : null}
              {actions.length > 0 && (
                <View style={styles.actions}>
                  {actions.map((a) => (
                    <View key={a.next} style={{ flex: 1 }}>
                      <Button title={a.label} variant={a.variant ?? 'primary'} onPress={() => update.mutate({ id: item.id, status: a.next })} />
                    </View>
                  ))}
                </View>
              )}
            </Card>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 16, fontWeight: '600', color: colors.text, flex: 1, marginRight: spacing.sm },
  meta: { fontSize: 13, color: colors.muted, marginTop: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
});
