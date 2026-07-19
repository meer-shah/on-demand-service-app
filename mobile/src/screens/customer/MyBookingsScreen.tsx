import { useEffect, useRef } from 'react';
import { Alert, FlatList, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useBookings, useUpdateBookingStatus } from '../../lib/hooks';
import { Screen, Card, Button, StatusBadge, Loading, EmptyState, ErrorView } from '../../components/ui';
import { ensureNotificationPermission, notifyStatusChanges } from '../../lib/notifications';
import { colors, spacing } from '../../lib/theme';
import type { Booking } from '../../lib/types';
import type { CustomerStackParams } from '../../navigation/types';

export default function MyBookingsScreen() {
  const nav = useNavigation<NativeStackNavigationProp<CustomerStackParams>>();
  const { data, isLoading, isFetching, error, refetch } = useBookings();
  const cancel = useUpdateBookingStatus();
  const seen = useRef<Record<number, string>>({});

  useEffect(() => {
    ensureNotificationPermission();
  }, []);

  // Diff fresh statuses against what we last saw → fire local notifications.
  useEffect(() => {
    if (data?.items) {
      notifyStatusChanges(seen.current, data.items).then((snap) => {
        seen.current = snap;
      });
    }
  }, [data]);

  function onCancel(b: Booking) {
    const doCancel = () => cancel.mutate({ id: b.id, status: 'CANCELLED' });
    // Alert.alert is a no-op on react-native-web, so use window.confirm there.
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`Cancel your "${b.service.name}" booking?`)) doCancel();
    } else {
      Alert.alert('Cancel booking', `Cancel your "${b.service.name}" booking?`, [
        { text: 'No' },
        { text: 'Yes', style: 'destructive', onPress: doCancel },
      ]);
    }
  }

  if (isLoading) return <Screen><Loading /></Screen>;
  if (error) return <Screen><ErrorView onRetry={refetch} /></Screen>;

  return (
    <Screen>
      <FlatList
        contentContainerStyle={{ padding: spacing.lg }}
        data={data?.items ?? []}
        keyExtractor={(b) => String(b.id)}
        onRefresh={refetch}
        refreshing={isFetching}
        ListEmptyComponent={<EmptyState message="No bookings yet — browse services to book" />}
        renderItem={({ item }) => (
          <Card>
            <Pressable onPress={() => nav.navigate('BookingDetail', { bookingId: item.id })}>
              <View style={styles.row}>
                <Text style={styles.name}>{item.service.name}</Text>
                <StatusBadge status={item.status} />
              </View>
              <Text style={styles.meta}>with {item.provider.name}</Text>
              <Text style={styles.meta}>{new Date(item.scheduledAt).toLocaleString()}</Text>
              {item.address ? <Text style={styles.meta}>{item.address}</Text> : null}
            </Pressable>
            {(item.status === 'PENDING' || item.status === 'ACCEPTED') && (
              <View style={{ marginTop: spacing.md }}>
                <Button title="Cancel booking" variant="danger" onPress={() => onCancel(item)} />
              </View>
            )}
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 16, fontWeight: '600', color: colors.text, flex: 1, marginRight: spacing.sm },
  meta: { fontSize: 13, color: colors.muted, marginTop: spacing.xs },
});
