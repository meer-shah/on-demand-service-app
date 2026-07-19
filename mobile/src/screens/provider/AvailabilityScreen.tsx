import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useAvailability, useSetAvailability } from '../../lib/hooks';
import { Screen, Button, Loading, ErrorView } from '../../components/ui';
import { colors, radius, spacing } from '../../lib/theme';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

interface Row {
  enabled: boolean;
  startTime: string;
  endTime: string;
}

const defaultRows = (): Row[] => DAYS.map((_, i) => ({ enabled: i >= 1 && i <= 5, startTime: '09:00', endTime: '17:00' }));

export default function AvailabilityScreen() {
  const { data, isLoading, error, refetch } = useAvailability();
  const save = useSetAvailability();
  const [rows, setRows] = useState<Row[]>(defaultRows());
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (data?.items) {
      const r: Row[] = DAYS.map(() => ({ enabled: false, startTime: '09:00', endTime: '17:00' }));
      for (const s of data.items) r[s.dayOfWeek] = { enabled: true, startTime: s.startTime, endTime: s.endTime };
      setRows(r);
    }
  }, [data]);

  const patch = (i: number, p: Partial<Row>) => setRows(rows.map((x, j) => (j === i ? { ...x, ...p } : x)));

  async function onSave() {
    setMsg('');
    const enabled = rows.map((r, i) => ({ ...r, dayOfWeek: i })).filter((r) => r.enabled);
    // Inline validation before hitting the API.
    const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/;
    for (const r of enabled) {
      if (!timeRe.test(r.startTime) || !timeRe.test(r.endTime)) {
        setMsg('Times must be in HH:MM format (e.g. 09:00).');
        return;
      }
      if (r.startTime >= r.endTime) {
        setMsg('Each day\'s start time must be before its end time.');
        return;
      }
    }
    const slots = enabled.map(({ dayOfWeek, startTime, endTime }) => ({ dayOfWeek, startTime, endTime }));
    try {
      await save.mutateAsync(slots);
      setMsg('Availability saved');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed to save');
    }
  }

  if (isLoading) return <Screen><Loading /></Screen>;
  if (error) return <Screen><ErrorView onRetry={refetch} /></Screen>;

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
        <Text style={styles.h}>Weekly availability</Text>
        {rows.map((r, i) => (
          <View key={i} style={styles.rowCard}>
            <Switch value={r.enabled} onValueChange={(v) => patch(i, { enabled: v })} />
            <Text style={styles.day}>{DAYS[i].slice(0, 3)}</Text>
            <TextInput style={styles.time} value={r.startTime} onChangeText={(t) => patch(i, { startTime: t })} editable={r.enabled} />
            <Text style={styles.dash}>–</Text>
            <TextInput style={styles.time} value={r.endTime} onChangeText={(t) => patch(i, { endTime: t })} editable={r.enabled} />
          </View>
        ))}
        {msg ? <Text style={styles.msg}>{msg}</Text> : null}
        <View style={{ marginTop: spacing.lg }}>
          <Button title={save.isPending ? 'Saving…' : 'Save availability'} onPress={onSave} disabled={save.isPending} />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  h: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  day: { width: 40, fontSize: 14, color: colors.text },
  time: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    width: 64,
    textAlign: 'center',
    color: colors.text,
  },
  dash: { color: colors.muted },
  msg: { color: colors.success, marginTop: spacing.md },
});
