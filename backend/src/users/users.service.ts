import { Injectable, NotFoundException } from '@nestjs/common';
import { TokenService } from '@nestjs/authentication';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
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
  passwordHash: string;
  fullName: string;
  timeZone: string | null;
}

/**
 * Users and their accounts. The only place that reads or writes the users
 * table, and the only place a password hash is ever loaded.
 */
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly tokens: TokenService,
    private readonly images: ImageStorage,
  ) {}

  findById(id: number) {
    return this.users.findOneBy({ id });
  }

  /** The user with their password hash, for sign-in only. */
  async findCredentials(email: string) {
    const user = await this.users
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email: normalizeEmail(email) })
      .getOne();
    if (!user) return null;
    const { passwordHash, ...rest } = user;
    return { user: Object.assign(new User(), rest), passwordHash };
  }

  /** Insert, and turn a duplicate email into the app's 400 (no lookup first: that would race). */
  async create({ email, passwordHash, fullName, timeZone }: NewUser) {
    try {
      const saved = await this.users.save(
        this.users.create({
          email: normalizeEmail(email),
          passwordHash,
          ...splitFullName(fullName),
          timeZone,
        }),
      );
      const { passwordHash: _hash, ...user } = saved;
      return Object.assign(new User(), user);
    } catch (error) {
      if (isUniqueViolation(error)) throw emailTaken();
      throw error;
    }
  }

  /** Changes name and/or email with one UPDATE … WHERE id, then returns the fresh row. */
  async updateAccount(
    id: number,
    changes: { fullName?: string; email?: string },
  ) {
    const patch: Partial<User> = {};
    if (changes.fullName !== undefined)
      Object.assign(patch, splitFullName(changes.fullName));
    if (changes.email !== undefined)
      patch.email = normalizeEmail(changes.email);

    if (Object.keys(patch).length > 0) {
      try {
        const result = await this.users.update({ id }, patch);
        if (!result.affected) throw new NotFoundException('Account not found.');
      } catch (error) {
        if (isUniqueViolation(error)) throw emailTaken();
        throw error;
      }
    }
    const user = await this.findById(id);
    if (!user) throw new NotFoundException('Account not found.');
    return user;
  }

  async updatePasswordHash(id: number, passwordHash: string) {
    await this.users.update({ id }, { passwordHash });
  }

  /** Remembers the zone the app reported, when it changed. */
  async rememberTimeZone(user: User, timeZone: string | null) {
    if (!timeZone || timeZone === user.timeZone) return;
    await this.users.update({ id: user.id }, { timeZone });
    user.timeZone = timeZone;
  }

  /**
   * Deletes the account. Signs every device out first; the user's own data
   * (profile, meals, weights, scans, …) goes with the row through ON DELETE
   * CASCADE, and their meal photos are deleted from storage.
   */
  async remove(id: number) {
    await this.tokens.revokeAll(String(id));
    await this.users.delete({ id });
    await this.images.removeUserImages(id);
  }
}
