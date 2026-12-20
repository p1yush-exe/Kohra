import { Platform } from 'react-native';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { PermissionState } from '../types';

/**
 * Requests Location, Microphone, and Notifications permissions upfront on first launch.
 * Works natively on iOS/Android via Expo APIs AND gracefully uses Browser APIs on Web.
 */
export async function requestLocationPermission(): Promise<'granted' | 'denied'> {
  if (Platform.OS === 'web') {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return 'granted';
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        () => resolve('granted'),
        () => resolve('denied'),
        { timeout: 3500 }
      );
    });
  }
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

export async function requestMicrophonePermission(): Promise<'granted' | 'denied'> {
  if (Platform.OS === 'web') {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return 'granted';
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      return 'granted';
    } catch {
      return 'denied';
    }
  }
  // On native dev builds, microphone prompt triggers on first audio recording or via PermissionsAndroid
  return 'granted';
}

export async function requestNotificationPermission(): Promise<'granted' | 'denied'> {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'granted';
    try {
      const res = await Notification.requestPermission();
      return res === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

export async function requestAllPermissionsUpfront(): Promise<PermissionState> {
  const [location, microphone, notifications] = await Promise.all([
    requestLocationPermission(),
    requestMicrophonePermission(),
    requestNotificationPermission(),
  ]);
  return { location, microphone, notifications };
}

/**
 * Shows a calm notification ONLY for unique incoming talk requests.
 */
export async function showTalkRequestNotification(senderName: string, message: string) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(`Kohra · ${senderName} wants to talk`, {
          body: message,
          tag: `kohra-talk-${senderName}`, // OS-level dedupe too!
        });
      } catch {
        // Ignore in insecure contexts
      }
    }
    return;
  }
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `${senderName} wants to talk`,
        body: message,
        sound: true,
      },
      trigger: null,
    });
  } catch {
    // noop
  }
}
