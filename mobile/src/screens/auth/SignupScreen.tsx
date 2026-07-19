import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../../lib/auth';
import { Screen, TextField, Button } from '../../components/ui';
import { colors, radius, spacing } from '../../lib/theme';
import type { AuthStackParams } from '../../navigation/types';

type Props = NativeStackScreenProps<AuthStackParams, 'Signup'>;
type SignupRole = 'CUSTOMER' | 'PROVIDER';

export default function SignupScreen({ navigation }: Props) {
  const { signup } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [role, setRole] = useState<SignupRole>('CUSTOMER');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit() {
    setError('');
    setLoading(true);
    try {
      await signup({ ...form, email: form.email.trim(), role });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign up failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Create account</Text>
        <Text style={styles.roleLabel}>I want to join as</Text>
        <View style={styles.roleRow}>
          {(['CUSTOMER', 'PROVIDER'] as SignupRole[]).map((r) => (
            <Pressable key={r} onPress={() => setRole(r)} style={[styles.roleBtn, role === r && styles.roleBtnActive]}>
              <Text style={[styles.roleText, role === r && styles.roleTextActive]}>{r === 'CUSTOMER' ? 'Customer' : 'Provider'}</Text>
            </Pressable>
          ))}
        </View>
        <TextField label="Name" value={form.name} onChangeText={(name) => setForm({ ...form, name })} />
        <TextField label="Email" autoCapitalize="none" keyboardType="email-address" value={form.email} onChangeText={(email) => setForm({ ...form, email })} />
        <TextField label="Phone" keyboardType="phone-pad" value={form.phone} onChangeText={(phone) => setForm({ ...form, phone })} />
        <TextField label="Password (min 8)" secureTextEntry value={form.password} onChangeText={(password) => setForm({ ...form, password })} />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button title={loading ? 'Creating…' : 'Sign up'} onPress={submit} disabled={loading} />
        <Text style={styles.link} onPress={() => navigation.goBack()}>
          Already have an account? Sign in
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.xl, justifyContent: 'center', flexGrow: 1 },
  title: { fontSize: 26, fontWeight: '700', color: colors.text, marginBottom: spacing.lg },
  roleLabel: { fontSize: 13, fontWeight: '500', color: colors.text, marginBottom: spacing.xs },
  roleRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  roleBtn: { flex: 1, paddingVertical: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: 'center', backgroundColor: colors.white },
  roleBtnActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  roleText: { fontSize: 14, fontWeight: '600', color: colors.text },
  roleTextActive: { color: colors.white },
  error: { color: colors.danger, marginBottom: spacing.md },
  link: { color: colors.brand, textAlign: 'center', marginTop: spacing.lg, fontWeight: '600' },
});
