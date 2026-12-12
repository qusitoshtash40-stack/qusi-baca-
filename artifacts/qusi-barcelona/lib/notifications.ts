import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const DEFAULT_CHANNEL = 'default';
const STATUS_PREFIX = '@qusi-barcelona/fixture-status:';
const EVENTS_PREFIX = '@qusi-barcelona/fixture-events:';

export async function configureMatchNotificationChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(DEFAULT_CHANNEL, {
    name: 'Match alerts',
    importance: Notifications.AndroidImportance.MAX,
    sound: 'default',
    vibrationPattern: [0, 250, 150, 250],
    lightColor: '#ee5a70',
  });
}

export async function getNotificationPermission() {
  if (Platform.OS === 'web') return { granted: false, canAskAgain: false };
  const permission = await Notifications.getPermissionsAsync();
  return {
    granted: permission.granted,
    canAskAgain: permission.canAskAgain,
  };
}

export async function requestNotificationPermission() {
  if (Platform.OS === 'web') return false;
  await configureMatchNotificationChannel();
  const existing = await Notifications.getPermissionsAsync();
  if (existing.granted) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function sendLocalNotification(title: string, body: string) {
  if (Platform.OS === 'web') return false;
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: 'default',
    },
    trigger: null,
  });
  return true;
}

export function fixtureStatusStorageKey(fixtureId: number) {
  return `${STATUS_PREFIX}${fixtureId}`;
}

export function fixtureEventsStorageKey(fixtureId: number) {
  return `${EVENTS_PREFIX}${fixtureId}`;
}

export async function readStoredNotificationState(key: string) {
  return AsyncStorage.getItem(key);
}

export async function saveNotificationState(key: string, value: string) {
  return AsyncStorage.setItem(key, value);
}
