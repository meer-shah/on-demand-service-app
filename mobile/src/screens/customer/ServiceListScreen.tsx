import { FlatList, StyleSheet, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useServices } from '../../lib/hooks';
import { Screen, Card, Loading, EmptyState, ErrorView } from '../../components/ui';
import { colors, spacing } from '../../lib/theme';
import type { CustomerStackParams } from '../../navigation/types';

export default function ServiceListScreen() {
  const nav = useNavigation<NativeStackNavigationProp<CustomerStackParams>>();
  const { data, isLoading, error, refetch } = useServices();

  if (isLoading) return <Screen><Loading /></Screen>;
  if (error) return <Screen><ErrorView onRetry={refetch} /></Screen>;

  return (
    <Screen>
      <FlatList
        contentContainerStyle={{ padding: spacing.lg }}
        data={data?.items ?? []}
        keyExtractor={(i) => String(i.id)}
        ListEmptyComponent={<EmptyState message="No services yet" />}
        renderItem={({ item }) => (
          <Card onPress={() => nav.navigate('ServiceDetail', { serviceId: item.id, serviceName: item.name })}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.meta}>
              {item.category?.name} · ${item.price} · {item.durationMinutes} min
            </Text>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: { fontSize: 16, fontWeight: '600', color: colors.text },
  meta: { fontSize: 13, color: colors.muted, marginTop: spacing.xs },
});
