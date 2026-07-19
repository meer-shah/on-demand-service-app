import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useBookings } from '../../lib/hooks';
import { Screen, Card, StatusBadge, Loading, EmptyState } from '../../components/ui';
import { colors, spacing } from '../../lib/theme';
import type { CustomerStackParams } from '../../navigation/types';

type Props = NativeStackScreenProps<CustomerStackParams, 'BookingDetail'>;

export default function BookingDetailScreen({ route }: Props) {
  const { bookingId } = route.params;
  const { data, isLoading } = useBookings();
  const b = data?.items.find((x) => x.id === bookingId);

  if (isLoading) return <Screen><Loading /></Screen>;
  if (!b) return <Screen><EmptyState message="Booking not found" /></Screen>;

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
        <Card>
          <View style={styles.row}>
            <Text style={styles.title}>{b.service.name}</Text>
            <StatusBadge status={b.status} />
          </View>
          <Text style={styles.meta}>Provider: {b.provider.name} · {b.provider.phone}</Text>
          <Text style={styles.meta}>When: {new Date(b.scheduledAt).toLocaleString()}</Text>
          <Text style={styles.meta}>Price: ${b.service.price}</Text>
          {b.address ? <Text style={styles.meta}>Address: {b.address}</Text> : null}
          {b.notes ? <Text style={styles.meta}>Notes: {b.notes}</Text> : null}
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  title: { fontSize: 18, fontWeight: '700', color: colors.text, flex: 1, marginRight: spacing.sm },
  meta: { fontSize: 14, color: colors.muted, marginTop: spacing.xs },
});
