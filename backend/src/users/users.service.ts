import {
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClerkUsers } from '../clerk/clerk-users.js';
import { isUniqueViolation } from '../common/database-errors.js';
import { ValidationFailedException } from '../common/pipes/validation.pipe.js';
import { ImageStorage } from '../storage/image-storage.js';
import { User } from './user.entity.js';
import { normalizeEmail, splitFullName } from './user.mapper.js';

const emailTaken = () =>
  new ValidationFailedException({
    email: ['An account with this email already exists. Sign in instead.'],
  });

export interface NewUser {
  email: string;
  fullName: string;
  timeZone: string | null;
  clerkUserId?: string | null;
}

/** Users and their accounts. The only place that reads or writes the users table. */
@Injectable()
export class UsersService {
  private readonly logger = new Logger('Users');

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly clerk: ClerkUsers,
    private readonly images: ImageStorage,
  ) {}

  findById(id: number) {
    return this.users.findOneBy({ id });
  }

  findByEmail(email: string) {
    return this.users.findOneBy({ email: normalizeEmail(email) });
  }

  /**
   * The NutriLens user for a Clerk user. Known Clerk id: that user (one
   * indexed lookup, the path every request takes). Otherwise, on the first
   * request after sign-up or after linking: ask Clerk for the verified email,
   * link the account with that email (so existing accounts keep their data)
   * or create one. An unverified email gets nothing (401): it would let
   * anyone claim another person's account.
   */
  async findOrLinkClerkUser(clerkUserId: string): Promise<User | null> {
    const known = await this.users.findOneBy({ clerkUserId });
    if (known) return known;

    let info;
    try {
      info = await this.clerk.find(clerkUserId);
    } catch (error) {
      // Not a 401: the token is fine, Clerk is just unreachable.
      this.logger.error(`Clerk user lookup failed: ${String(error)}`);
      throw new ServiceUnavailableException(
        'Sign-in is unavailable right now. Try again in a minute.',
      );
    }
    if (!info?.verifiedEmail) return null;

    const email = normalizeEmail(info.verifiedEmail);
    const existing = await this.users.findOneBy({ email });
    try {
      if (existing) {
        await this.users.update({ id: existing.id }, { clerkUserId });
        existing.clerkUserId = clerkUserId;
        return existing;
      }
      return await this.users.save(
        this.users.create({
          email,
          clerkUserId,
          passwordHash: '',
          firstName: info.firstName.trim().slice(0, 100),
          lastName: info.lastName.trim().slice(0, 100),
          timeZone: null,
        }),
      );
    } catch (error) {
      // Two first requests at once: the other one linked or created it.
      if (isUniqueViolation(error)) {
        return this.users.findOneBy({ clerkUserId });
      }
      throw error;
    }
  }

  /** Insert, and turn a duplicate email into the app's 400 (no lookup first: that would race). */
  async create({ email, fullName, timeZone, clerkUserId = null }: NewUser) {
    try {
      return await this.users.save(
        this.users.create({
          email: normalizeEmail(email),
          passwordHash: '',
          clerkUserId,
          ...splitFullName(fullName),
          timeZone,
        }),
      );
    } catch (error) {
      if (isUniqueViolation(error)) throw emailTaken();
      throw error;
    }
  }

  /**
   * Changes the name with one UPDATE … WHERE id, then returns the fresh row.
   * The email isn't changed here: it is the Clerk sign-in email.
   */
  async updateAccount(id: number, changes: { fullName?: string }) {
    if (changes.fullName !== undefined) {
      const result = await this.users.update(
        { id },
        splitFullName(changes.fullName),
      );
      if (!result.affected) throw new NotFoundException('Account not found.');
    }
    const user = await this.findById(id);
    if (!user) throw new NotFoundException('Account not found.');
    return user;
  }

  /** Remembers the zone the app reported, when it changed. */
  async rememberTimeZone(user: User, timeZone: string | null) {
    if (!timeZone || timeZone === user.timeZone) return;
    await this.users.update({ id: user.id }, { timeZone });
    user.timeZone = timeZone;
  }

  /**
   * Deletes the account: the Clerk user first (so the person is signed out
   * everywhere and can't sign back in to an empty account by accident), then
   * the row. The user's own data (profile, meals, weights, scans, …) goes with
   * it through ON DELETE CASCADE, and their meal photos are deleted from storage.
   */
  async remove(id: number) {
    const user = await this.findById(id);
    if (!user) return;
    if (user.clerkUserId) {
      try {
        await this.clerk.remove(user.clerkUserId);
      } catch {
        throw new ServiceUnavailableException(
          "Your account couldn't be deleted right now. Try again in a minute.",
        );
      }
    }
    await this.users.delete({ id });
    await this.images.removeUserImages(id);
  }
}
