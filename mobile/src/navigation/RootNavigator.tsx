import { useAuth } from '../lib/auth';
import { Loading } from '../components/ui';
import { AuthNavigator } from './AuthNavigator';
import { CustomerNavigator } from './CustomerNavigator';
import { ProviderNavigator } from './ProviderNavigator';

// Role-aware root: the tab set is chosen by user.role after login — no manual
// mode switch. Admins use the web panel; on mobile they get the customer view.
export function RootNavigator() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <AuthNavigator />;
  return user.role === 'PROVIDER' ? <ProviderNavigator /> : <CustomerNavigator />;
}
