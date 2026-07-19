import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { useUpdateProfile } from '../lib/hooks';
import { Screen, TextField, Button } from '../components/ui';
import { colors, spacing } from '../lib/theme';

export default function ProfileScreen() {
  const { user, setUser, logout } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [msg, setMsg] = useState('');
  const update = useUpdateProfile();

  async function save() {
    setMsg('');
    if (!name.trim()) return setMsg('Name is required.');
    if (phone.trim().length < 5) return setMsg('Phone must be at least 5 characters.');
    try {
      const { user: u } = await update.mutateAsync({ name: name.trim(), phone: phone.trim() });
      setUser(u);
      setMsg('Profile saved');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed to save');
    }
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Profile</Text>
        <Text style={styles.meta}>{user?.email} · {user?.role}</Text>
        <View style={{ height: spacing.lg }} />
        <TextField label="Name" value={name} onChangeText={setName} />
        <TextField label="Phone" keyboardType="phone-pad" value={phone} onChangeText={setPhone} />
        {msg ? <Text style={styles.msg}>{msg}</Text> : null}
        <Button title={update.isPending ? 'Saving…' : 'Save profile'} onPress={save} disabled={update.isPending} />
        <View style={{ height: spacing.lg }} />
        <Button title="Log out" variant="secondary" onPress={logout} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '700', color: colors.text },
  meta: { fontSize: 14, color: colors.muted, marginTop: spacing.xs },
  msg: { color: colors.success, marginBottom: spacing.md },
});
