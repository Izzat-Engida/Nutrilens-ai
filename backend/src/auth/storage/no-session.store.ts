import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  type SessionRecord,
  type SessionStore,
} from '@nestjs/authentication';

/**
 * This API signs in with bearer tokens only and never creates cookie
 * sessions. Password reset still asks the session store to end the user's
 * sessions, so this store answers "there are none" (true here), instead of
 * the package's in-memory default, which it refuses to use in production.
 * Creating a session is a programming error and throws.
 */
@Injectable()
export class NoSessionStore implements SessionStore {
  constructor(storage: AuthenticationStorage) {
    storage.registerSource({ sessions: this });
  }

  getSession(): Promise<SessionRecord | undefined> {
    return Promise.resolve(undefined);
  }

  createSession(): Promise<void> {
    return Promise.reject(
      new Error('Sessions are not used: this API signs in with bearer tokens.'),
    );
  }

  touchSession(): Promise<void> {
    return Promise.resolve();
  }

  deleteSession(): Promise<boolean> {
    return Promise.resolve(false);
  }

  listUserSessions(): Promise<SessionRecord[]> {
    return Promise.resolve([]);
  }

  deleteUserSessions(): Promise<void> {
    return Promise.resolve();
  }
}
