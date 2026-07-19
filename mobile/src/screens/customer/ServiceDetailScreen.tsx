import { FlatList, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useServiceProviders } from '../../lib/hooks';
import { Screen, Card, Loading, EmptyState, ErrorView } from '../../components/ui';
import { colors, spacing } from '../../lib/theme';
import type { CustomerStackParams } from '../../navigation/types';

type Props = NativeStackScreenProps<CustomerStackParams, 'ServiceDetail'>;

export default function ServiceDetailScreen({ route, navigation }: Props) {
  const { serviceId, serviceName } = route.params;
  const { data, isLoading, error, refetch } = useServiceProviders(serviceId);

  return (
    <Screen>
      <FlatList
        contentContainerStyle={{ padding: spacing.lg }}
        ListHeaderComponent={<Text style={styles.h}>Choose a provider</Text>}
        data={data?.items ?? []}
        keyExtractor={(p) => String(p.id)}
        ListEmptyComponent={
          isLoading ? <Loading /> : error ? <ErrorView onRetry={refetch} /> : <EmptyState message="No providers offer this service yet" />
        }
        renderItem={({ item }) => (
          <Card
            onPress={() =>
              navigation.navigate('Book', { serviceId, serviceName, providerId: item.id, providerName: item.name })
            }
          >
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.meta}>Tap to book</Text>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  h: { fontSize: 15, color: colors.muted, marginBottom: spacing.md },
  name: { fontSize: 16, fontWeight: '600', color: colors.text },
  meta: { fontSize: 13, color: colors.muted, marginTop: spacing.xs },
});
