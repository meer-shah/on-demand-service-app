import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ServiceListScreen from '../screens/customer/ServiceListScreen';
import MyBookingsScreen from '../screens/customer/MyBookingsScreen';
import ServiceDetailScreen from '../screens/customer/ServiceDetailScreen';
import BookScreen from '../screens/customer/BookScreen';
import BookingDetailScreen from '../screens/customer/BookingDetailScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { colors } from '../lib/theme';
import type { CustomerStackParams, CustomerTabsParams } from './types';

const Tabs = createBottomTabNavigator<CustomerTabsParams>();

function CustomerTabs() {
  return (
    <Tabs.Navigator screenOptions={{ tabBarActiveTintColor: colors.brand }}>
      <Tabs.Screen name="Home" component={ServiceListScreen} options={{ title: 'Services' }} />
      <Tabs.Screen name="Bookings" component={MyBookingsScreen} options={{ title: 'My Bookings' }} />
      <Tabs.Screen name="Profile" component={ProfileScreen} />
    </Tabs.Navigator>
  );
}

const Stack = createNativeStackNavigator<CustomerStackParams>();

export function CustomerNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Tabs" component={CustomerTabs} options={{ headerShown: false }} />
      <Stack.Screen name="ServiceDetail" component={ServiceDetailScreen} options={({ route }) => ({ title: route.params.serviceName })} />
      <Stack.Screen name="Book" component={BookScreen} options={{ title: 'Book a service' }} />
      <Stack.Screen name="BookingDetail" component={BookingDetailScreen} options={{ title: 'Booking' }} />
    </Stack.Navigator>
  );
}
