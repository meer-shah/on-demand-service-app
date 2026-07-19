import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCreateBooking } from '../../lib/hooks';
import { Screen, TextField, Button } from '../../components/ui';
import { colors, radius, spacing } from '../../lib/theme';
import type { CustomerStackParams } from '../../navigation/types';

type Props = NativeStackScreenProps<CustomerStackParams, 'Book'>;

// Preset future slots (next 3 days at 10:00 / 14:00) — avoids a native date-picker
// dependency while still guaranteeing a valid future scheduledAt.
function futureSlots() {
  const out: { label: string; iso: string }[] = [];
  for (let d = 1; d <= 3; d++) {
    for (const h of [10, 14]) {
      const dt = new Date();
      dt.setDate(dt.getDate() + d);
      dt.setHours(h, 0, 0, 0);
      out.push({
        label: dt.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
        iso: dt.toISOString(),
      });
    }
  }
  return out;
}

export default function BookScreen({ route, navigation }: Props) {
  const { serviceName, serviceId, providerId, providerName } = route.params;
  const slots = useMemo(futureSlots, []);
  const [selected, setSelected] = useState<string | null>(null);
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const create = useCreateBooking();

  async function submit() {
    if (!selected) {
      setError('Please pick a time.');
      return;
    }
    setError('');
    try {
      await create.mutateAsync({ serviceId, providerId, scheduledAt: selected, address: address || undefined });
      navigation.navigate('Tabs');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to book');
    }
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>{serviceName}</Text>
        <Text style={styles.sub}>with {providerName}</Text>

        <Text style={styles.label}>Pick a time</Text>
        <View style={styles.slots}>
          {slots.map((s) => (
            <Pressable
              key={s.iso}
              onPress={() => setSelected(s.iso)}
              style={[styles.slot, selected === s.iso && styles.slotActive]}
            >
              <Text style={[styles.slotText, selected === s.iso && styles.slotTextActive]}>{s.label}</Text>
            </Pressable>
          ))}
        </View>

        <TextField label="Address (optional)" value={address} onChangeText={setAddress} />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button title={create.isPending ? 'Booking…' : 'Confirm booking'} onPress={submit} disabled={create.isPending} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  sub: { fontSize: 15, color: colors.muted, marginBottom: spacing.lg },
  label: { fontSize: 13, fontWeight: '500', color: colors.text, marginBottom: spacing.sm },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },
  slot: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, backgroundColor: colors.white },
  slotActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  slotText: { fontSize: 13, color: colors.text },
  slotTextActive: { color: colors.white, fontWeight: '600' },
  error: { color: colors.danger, marginBottom: spacing.md },
});
