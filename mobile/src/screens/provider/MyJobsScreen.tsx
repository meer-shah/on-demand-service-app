import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useBookings, useUpdateBookingStatus } from '../../lib/hooks';
import { Screen, Card, Button, StatusBadge, Loading, EmptyState, ErrorView } from '../../components/ui';
import { colors, radius, spacing } from '../../lib/theme';
import type { BookingStatus } from '../../lib/types';

const SEGMENTS = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'IN_PROGRESS', label: 'Active' },
  { key: 'PAST', label: 'Past' },
] as const;
type Segment = (typeof SEGMENTS)[number]['key'];
const PAST: BookingStatus[] = ['COMPLETED', 'REJECTED', 'CANCELLED'];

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
  const { data, isLoading, isFetching, error, refetch } = useBookings();
  const update = useUpdateBookingStatus();
  const [seg, setSeg] = useState<Segment>('PENDING');

  if (isLoading) return <Screen><Loading /></Screen>;
  if (error) return <Screen><ErrorView onRetry={refetch} /></Screen>;

  const filtered = (data?.items ?? []).filter((b) => (seg === 'PAST' ? PAST.includes(b.status) : b.status === seg));

  return (
    <Screen>
      <View style={styles.segments}>
        {SEGMENTS.map((s) => (
          <Pressable key={s.key} onPress={() => setSeg(s.key)} style={[styles.seg, seg === s.key && styles.segActive]}>
            <Text style={[styles.segText, seg === s.key && styles.segTextActive]}>{s.label}</Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: spacing.lg }}
        data={filtered}
        keyExtractor={(b) => String(b.id)}
        onRefresh={refetch}
        refreshing={isFetching}
        ListEmptyComponent={<EmptyState message="No jobs in this tab" />}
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
  segments: { flexDirection: 'row', gap: spacing.xs, padding: spacing.sm, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  seg: { flex: 1, paddingVertical: spacing.sm, borderRadius: radius.sm, alignItems: 'center' },
  segActive: { backgroundColor: colors.brand },
  segText: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  segTextActive: { color: colors.white },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 16, fontWeight: '600', color: colors.text, flex: 1, marginRight: spacing.sm },
  meta: { fontSize: 13, color: colors.muted, marginTop: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
});
