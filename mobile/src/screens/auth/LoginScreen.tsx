import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../../lib/auth';
import { Screen, TextField, Button } from '../../components/ui';
import { colors, spacing } from '../../lib/theme';
import type { AuthStackParams } from '../../navigation/types';

type Props = NativeStackScreenProps<AuthStackParams, 'Login'>;

export default function LoginScreen({ navigation }: Props) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit() {
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Service App</Text>
        <Text style={styles.sub}>Sign in to continue</Text>
        <TextField label="Email" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
        <TextField label="Password" secureTextEntry value={password} onChangeText={setPassword} />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button title={loading ? 'Signing in…' : 'Sign in'} onPress={submit} disabled={loading} />
        <Text style={styles.link} onPress={() => navigation.navigate('Signup')}>
          No account? Sign up
        </Text>
        <Text style={styles.demo}>Demo: customer1@demo.dev / Password123!{'\n'}Provider: provider1@demo.dev</Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.xl, justifyContent: 'center', flexGrow: 1 },
  title: { fontSize: 28, fontWeight: '700', color: colors.text },
  sub: { fontSize: 15, color: colors.muted, marginBottom: spacing.xl },
  error: { color: colors.danger, marginBottom: spacing.md },
  link: { color: colors.brand, textAlign: 'center', marginTop: spacing.lg, fontWeight: '600' },
  demo: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: spacing.xl },
});
