import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { Booking } from './types';

// Local notifications aren't meaningfully supported under react-native-web here,
// and the permission APIs can throw — so we no-op on web.
const isWeb = Platform.OS === 'web';

// Mocked "push": a local on-device notification, fired when the customer app
// notices (on refetch) that a booking's status changed since it last saw it.
// No FCM/APNs, no backend push — only fires while the app is open/recent.

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

let permissionAsked = false;

export async function ensureNotificationPermission(): Promise<boolean> {
  if (isWeb) return false;
  if (permissionAsked) {
    const current = await Notifications.getPermissionsAsync();
    return current.granted;
  }
  permissionAsked = true;
  const { granted } = await Notifications.requestPermissionsAsync();
  return granted;
}

// Compare a fresh booking list against the previously-seen statuses and fire a
// notification for each one that changed. Returns the new snapshot to store.
export async function notifyStatusChanges(
  previous: Record<number, string>,
  bookings: Booking[],
): Promise<Record<number, string>> {
  const snapshot: Record<number, string> = {};
  const changed: Booking[] = [];

  for (const b of bookings) {
    snapshot[b.id] = b.status;
    if (previous[b.id] && previous[b.id] !== b.status) changed.push(b);
  }

  if (changed.length && !isWeb) {
    const granted = await ensureNotificationPermission();
    if (granted) {
      for (const b of changed) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Booking update',
            body: `Your "${b.service.name}" booking is now ${b.status.replace('_', ' ').toLowerCase()}.`,
            data: { bookingId: b.id },
          },
          trigger: null, // immediately
        });
      }
    }
  }

  return snapshot;
}
