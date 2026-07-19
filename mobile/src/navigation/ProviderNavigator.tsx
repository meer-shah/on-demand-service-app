import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import MyJobsScreen from '../screens/provider/MyJobsScreen';
import MyServicesScreen from '../screens/provider/MyServicesScreen';
import AvailabilityScreen from '../screens/provider/AvailabilityScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { colors } from '../lib/theme';
import type { ProviderTabsParams } from './types';

const Tabs = createBottomTabNavigator<ProviderTabsParams>();

export function ProviderNavigator() {
  return (
    <Tabs.Navigator screenOptions={{ tabBarActiveTintColor: colors.brand }}>
      <Tabs.Screen name="Jobs" component={MyJobsScreen} options={{ title: 'My Jobs' }} />
      <Tabs.Screen name="Services" component={MyServicesScreen} options={{ title: 'My Services' }} />
      <Tabs.Screen name="Availability" component={AvailabilityScreen} />
      <Tabs.Screen name="Profile" component={ProfileScreen} />
    </Tabs.Navigator>
  );
}
