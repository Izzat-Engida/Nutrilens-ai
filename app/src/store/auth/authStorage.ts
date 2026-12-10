import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type { User } from './authSlice';

const AUTH_STORAGE_KEY = 'nutrilens.auth.session';

export interface StoredAuthSession {
  accessToken: string;
  refreshToken: string;
  user: User;
}

/**
 * Where the signed-in session is kept between launches: the device keychain
 * (SecureStore) on Android/iOS, localStorage on web. Browsers can block
 * storage (private windows, cleared site data), so web access never throws;
 * the user just signs in again.
 */
const webStorage = {
  get: () => {
    try {
      return globalThis.localStorage?.getItem(AUTH_STORAGE_KEY) ?? null;
    } catch {
      return null;
    }
  },
  set: (value: string) => {
    try {
      globalThis.localStorage?.setItem(AUTH_STORAGE_KEY, value);
    } catch {
      // Storage unavailable: the session lasts until the tab closes.
    }
  },
  remove: () => {
    try {
      globalThis.localStorage?.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Nothing stored.
    }
  },
};

const isWeb = Platform.OS === 'web';

export const saveAuthSession = async (session: StoredAuthSession) => {
  const value = JSON.stringify(session);
  if (isWeb) webStorage.set(value);
  else await SecureStore.setItemAsync(AUTH_STORAGE_KEY, value);
};

export const restoreAuthSession = async (): Promise<StoredAuthSession | null> => {
  const storedSession = isWeb ? webStorage.get() : await SecureStore.getItemAsync(AUTH_STORAGE_KEY);
  if (!storedSession) return null;

  try {
    const session = JSON.parse(storedSession) as Partial<StoredAuthSession>;
    if (
      typeof session.accessToken !== 'string' ||
      typeof session.refreshToken !== 'string' ||
      !session.user ||
      typeof session.user.id !== 'number' ||
      typeof session.user.email !== 'string'
    ) {
      return null;
    }
    return session as StoredAuthSession;
  } catch {
    return null;
  }
};

export const clearAuthSession = async () => {
  if (isWeb) webStorage.remove();
  else await SecureStore.deleteItemAsync(AUTH_STORAGE_KEY);
};
