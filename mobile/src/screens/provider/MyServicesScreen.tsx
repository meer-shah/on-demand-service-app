import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useServices, useOfferedServices, useSetOfferedServices } from '../../lib/hooks';
import { Screen, Button, Loading, ErrorView, EmptyState } from '../../components/ui';
import { colors, radius, spacing } from '../../lib/theme';

// A provider picks which services they offer — without this, a self-registered
// provider offers nothing and can never appear in a customer's provider list.
export default function MyServicesScreen() {
  const services = useServices();
  const offered = useOfferedServices();
  const save = useSetOfferedServices();
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (offered.data) setSelected(new Set(offered.data.items.map((o) => o.serviceId)));
  }, [offered.data]);

  function toggle(id: number) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  }

  async function onSave() {
    setMsg('');
    try {
      await save.mutateAsync([...selected]);
      setMsg('Saved');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed to save');
    }
  }

  if (services.isLoading || offered.isLoading) return <Screen><Loading /></Screen>;
  if (services.error) return <Screen><ErrorView onRetry={services.refetch} /></Screen>;
  if (offered.error) return <Screen><ErrorView onRetry={offered.refetch} /></Screen>;

  return (
    <Screen>
      <FlatList
        contentContainerStyle={{ padding: spacing.lg }}
        data={services.data?.items ?? []}
        keyExtractor={(s) => String(s.id)}
        ListHeaderComponent={<Text style={styles.h}>Tap the services you offer</Text>}
        ListEmptyComponent={<EmptyState message="No services in the catalog yet" />}
        renderItem={({ item }) => {
          const on = selected.has(item.id);
          return (
            <Pressable onPress={() => toggle(item.id)} style={[styles.row, on && styles.rowOn]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.meta}>{item.category?.name} · ${item.price}</Text>
              </View>
              <Text style={[styles.check, on && styles.checkOn]}>{on ? '✓' : '+'}</Text>
            </Pressable>
          );
        }}
      />
      <View style={styles.footer}>
        {msg ? <Text style={styles.msg}>{msg}</Text> : null}
        <Button title={save.isPending ? 'Saving…' : `Save (${selected.size} selected)`} onPress={onSave} disabled={save.isPending} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  h: { fontSize: 15, color: colors.muted, marginBottom: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  rowOn: { borderColor: colors.brand },
  name: { fontSize: 15, fontWeight: '600', color: colors.text },
  meta: { fontSize: 13, color: colors.muted, marginTop: 2 },
  check: { fontSize: 18, color: colors.muted, width: 28, textAlign: 'center' },
  checkOn: { color: colors.brand, fontWeight: '700' },
  footer: { padding: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.white, gap: spacing.sm },
  msg: { color: colors.success, textAlign: 'center' },
});
