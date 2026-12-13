import { Logger } from '@nestjs/common';

/** What we need from a Clerk user to link or create the NutriLens account. */
export interface ClerkUserInfo {
  id: string;
  /** The primary email, or null when it isn't verified (then we don't trust it). */
  verifiedEmail: string | null;
  firstName: string;
  lastName: string;
}

/** Clerk's user directory (the Backend API). Abstract so tests can fake it. */
export abstract class ClerkUsers {
  /** The user, or null when Clerk doesn't know them. Throws when Clerk can't be reached. */
  abstract find(clerkUserId: string): Promise<ClerkUserInfo | null>;
  /** Deletes the Clerk user; a user Clerk no longer has counts as deleted. */
  abstract remove(clerkUserId: string): Promise<void>;
}

const TIMEOUT_MS = 10_000;

interface ClerkApiUser {
  id: string;
  first_name: string | null;
  last_name: string | null;
  primary_email_address_id: string | null;
  email_addresses?: {
    id: string;
    email_address: string;
    verification: { status: string } | null;
  }[];
}

/** Clerk's Backend API (api.clerk.com), with the instance's secret key. */
export class HttpClerkUsers extends ClerkUsers {
  private readonly logger = new Logger('Clerk');

  constructor(
    private readonly secretKey: string,
    private readonly baseUrl: string,
    private readonly fetchFn: typeof fetch = fetch,
  ) {
    super();
  }

  async find(clerkUserId: string): Promise<ClerkUserInfo | null> {
    const response = await this.request('GET', clerkUserId);
    if (response.status === 404) return null;
    if (!response.ok) {
      throw new Error(`Clerk answered ${response.status} for a user lookup.`);
    }
    const user = (await response.json()) as ClerkApiUser;
    const primary = user.email_addresses?.find(
      (address) => address.id === user.primary_email_address_id,
    );
    return {
      id: user.id,
      verifiedEmail:
        primary?.verification?.status === 'verified'
          ? primary.email_address
          : null,
      firstName: user.first_name ?? '',
      lastName: user.last_name ?? '',
    };
  }

  async remove(clerkUserId: string) {
    const response = await this.request('DELETE', clerkUserId);
    if (!response.ok && response.status !== 404) {
      this.logger.error(
        `Clerk answered ${response.status} when deleting a user.`,
      );
      throw new Error('Could not delete the Clerk user.');
    }
  }

  private request(method: 'GET' | 'DELETE', clerkUserId: string) {
    const url = new URL(
      `v1/users/${encodeURIComponent(clerkUserId)}`,
      this.baseUrl,
    );
    return this.fetchFn(url, {
      method,
      headers: { Authorization: `Bearer ${this.secretKey}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  }
}
