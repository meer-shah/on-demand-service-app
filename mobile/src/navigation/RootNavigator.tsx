import { StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { Screen, Loading, Button } from '../components/ui';
import { colors, spacing } from '../lib/theme';
import { AuthNavigator } from './AuthNavigator';
import { CustomerNavigator } from './CustomerNavigator';
import { ProviderNavigator } from './ProviderNavigator';

// Role-aware root: the tab set is chosen by user.role after login — no manual
// mode switch. Admins belong on the web panel, so they're shown a notice here.
export function RootNavigator() {
  const { user, loading, logout } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <AuthNavigator />;

  if (user.role === 'ADMIN') {
    return (
      <Screen>
        <View style={styles.center}>
          <Text style={styles.title}>Admin accounts use the web panel</Text>
          <Text style={styles.msg}>This app is for customers and providers. Please sign in to the admin website instead.</Text>
          <Button title="Log out" variant="secondary" onPress={logout} />
        </View>
      </Screen>
    );
  }

  return user.role === 'PROVIDER' ? <ProviderNavigator /> : <CustomerNavigator />;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  title: { fontSize: 18, fontWeight: '700', color: colors.text, textAlign: 'center' },
  msg: { fontSize: 14, color: colors.muted, textAlign: 'center' },
});
