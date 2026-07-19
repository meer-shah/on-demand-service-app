import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useServices } from '../../lib/hooks';
import { Screen, Card, Loading, EmptyState, ErrorView } from '../../components/ui';
import { colors, radius, spacing } from '../../lib/theme';
import type { CustomerStackParams } from '../../navigation/types';

export default function ServiceListScreen() {
  const nav = useNavigation<NativeStackNavigationProp<CustomerStackParams>>();
  const { data, isLoading, error, refetch } = useServices();
  const [category, setCategory] = useState<number | null>(null);

  const categories = useMemo(() => {
    const map = new Map<number, string>();
    (data?.items ?? []).forEach((s) => s.category && map.set(s.category.id, s.category.name));
    return [...map.entries()].map(([id, name]) => ({ id, name }));
  }, [data]);

  if (isLoading) return <Screen><Loading /></Screen>;
  if (error) return <Screen><ErrorView onRetry={refetch} /></Screen>;

  const items = (data?.items ?? []).filter((s) => category === null || s.category?.id === category);
  const chips = [{ id: null as number | null, name: 'All' }, ...categories];

  return (
    <Screen>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsBar} contentContainerStyle={styles.chips}>
        {chips.map((c) => (
          <Pressable key={String(c.id)} onPress={() => setCategory(c.id)} style={[styles.chip, category === c.id && styles.chipActive]}>
            <Text style={[styles.chipText, category === c.id && styles.chipTextActive]}>{c.name}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <FlatList
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: spacing.lg }}
        data={items}
        keyExtractor={(i) => String(i.id)}
        ListEmptyComponent={<EmptyState message="No services in this category" />}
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
  chipsBar: { flexGrow: 0, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  chips: { padding: spacing.sm, gap: spacing.sm },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  chipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  chipText: { fontSize: 13, color: colors.text },
  chipTextActive: { color: colors.white, fontWeight: '600' },
  name: { fontSize: 16, fontWeight: '600', color: colors.text },
  meta: { fontSize: 13, color: colors.muted, marginTop: spacing.xs },
});
