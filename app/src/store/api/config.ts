import { Platform } from 'react-native';

/**
 * Where the NutriLens API is. Set EXPO_PUBLIC_API_URL in app/.env (see
 * .env.example). Without it: localhost on web and iOS simulator, and the
 * Android emulator's alias for the computer (10.0.2.2). A phone on Wi-Fi
 * needs the computer's LAN address, e.g. http://192.168.1.20:3000.
 */
export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ??
  (Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000')
).replace(/\/+$/, '');

/**
 * EXPO_PUBLIC_USE_MOCK=1 answers every request from the on-device mock
 * (store/mock/mockBackend.ts) instead of the API: for UI work without a server.
 */
export const USE_MOCK = process.env.EXPO_PUBLIC_USE_MOCK === '1';

/** The device's time zone, sent with every request so "today" is the user's day. */
export const deviceTimeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
};
