import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  type EmailTokenPurpose,
  type EmailTokenRecord,
  type EmailTokenStore,
  type RefreshTokenRecord,
  type RefreshTokenStore,
} from '@nestjs/authentication';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, In, LessThanOrEqual } from 'typeorm';
import {
  EmailTokenRow,
  RefreshTokenRow,
  RevokedTokenFamilyRow,
} from './auth-tables.entity.js';

/**
 * Refresh tokens and password reset links for @nestjs/authentication, in our
 * own database. Rules from the package's store contracts, which
 * `typeorm-auth.store.spec.ts` runs against this class:
 *
 * - `markRefreshTokenUsed` and `consumeEmailToken` are single conditional
 *   writes, so of two concurrent calls exactly one wins (that is how a stolen,
 *   reused refresh token is detected, and how a reset link works once).
 * - Optional fields come back `undefined`, never `null`.
 * - Expired rows are pruned on each save, so the tables stay bounded.
 */
@Injectable()
export class TypeOrmAuthStore implements RefreshTokenStore, EmailTokenStore {
  /** Most outstanding reset links kept; anyone can request one, so the table is capped. */
  maxPendingEmailTokens = 10_000;

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ refreshTokens: this, emailTokens: this });
  }

  private get refreshTokens() {
    return this.dataSource.getRepository(RefreshTokenRow);
  }
  private get revokedFamilies() {
    return this.dataSource.getRepository(RevokedTokenFamilyRow);
  }
  private get emailTokens() {
    return this.dataSource.getRepository(EmailTokenRow);
  }

  // ---------------------------------------------------------------- refresh tokens

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const row = await this.refreshTokens.findOneBy({ id });
    if (!row) return undefined;
    return {
      id: row.id,
      familyId: row.familyId,
      userId: row.userId,
      createdAt: row.createdAt,
      expiresAt: row.expiresAt,
      familyExpiresAt: row.familyExpiresAt,
      ...(row.usedAt ? { usedAt: row.usedAt } : {}),
      ...(row.claims
        ? { claims: JSON.parse(row.claims) as Record<string, unknown> }
        : {}),
    };
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    await this.refreshTokens.insert({
      id: record.id,
      familyId: record.familyId,
      userId: record.userId,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
      familyExpiresAt: record.familyExpiresAt,
      usedAt: record.usedAt ?? null,
      claims: record.claims ? JSON.stringify(record.claims) : null,
    });
    // Families past their absolute lifetime can't be refreshed any more: drop
    // their tokens and their revocation together. Times come from the token
    // service's clock (the record), never the store's.
    const expired = await this.refreshTokens
      .createQueryBuilder('t')
      .select('DISTINCT t.family_id', 'familyId')
      .where('t.family_expires_at <= :at', { at: record.createdAt })
      .getRawMany<{ familyId: string }>();
    if (expired.length > 0) {
      const familyIds = expired.map((row) => row.familyId);
      await this.refreshTokens.delete({ familyId: In(familyIds) });
      await this.revokedFamilies.delete({ familyId: In(familyIds) });
    }
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    // One conditional UPDATE: only the first of concurrent calls changes a row.
    const result = await this.refreshTokens
      .createQueryBuilder()
      .update()
      .set({ usedAt: at })
      .where('id = :id AND used_at IS NULL', { id })
      .execute();
    return result.affected === 1;
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    await this.revokeFamilies([familyId]);
  }

  async isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    return this.revokedFamilies.existsBy({ familyId });
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    const rows = await this.refreshTokens
      .createQueryBuilder('t')
      .select('DISTINCT t.family_id', 'familyId')
      .where('t.user_id = :userId', { userId })
      .getRawMany<{ familyId: string }>();
    await this.revokeFamilies(rows.map((row) => row.familyId));
  }

  /** Inserts revocations, ignoring families already revoked (idempotent). */
  private async revokeFamilies(familyIds: string[]) {
    if (familyIds.length === 0) return;
    await this.revokedFamilies
      .createQueryBuilder()
      .insert()
      .values(familyIds.map((familyId) => ({ familyId })))
      .orIgnore()
      .execute();
  }

  // ---------------------------------------------------------------- email tokens

  async saveEmailToken(record: EmailTokenRecord): Promise<void> {
    await this.emailTokens.insert({
      id: record.id,
      purpose: record.purpose,
      userId: record.userId,
      email: record.email,
      fingerprint: record.fingerprint ?? null,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
    });
    await this.emailTokens.delete({
      expiresAt: LessThanOrEqual(record.createdAt),
    });

    // Over the cap: drop the ones that expire first.
    const count = await this.emailTokens.count();
    const excess = count - this.maxPendingEmailTokens;
    if (excess > 0) {
      const oldest = await this.emailTokens.find({
        select: { id: true },
        order: { expiresAt: 'ASC' },
        take: excess,
      });
      await this.emailTokens.delete({ id: In(oldest.map((row) => row.id)) });
    }
  }

  async consumeEmailToken(
    id: string,
    purpose: EmailTokenPurpose,
  ): Promise<EmailTokenRecord | undefined> {
    const row = await this.emailTokens.findOneBy({ id, purpose });
    if (!row) return undefined;
    // The DELETE decides: of concurrent consumers only one removes the row.
    const result = await this.emailTokens.delete({ id, purpose });
    if (result.affected !== 1) return undefined;
    return {
      id: row.id,
      purpose: row.purpose as EmailTokenPurpose,
      userId: row.userId,
      email: row.email,
      ...(row.fingerprint ? { fingerprint: row.fingerprint } : {}),
      createdAt: row.createdAt,
      expiresAt: row.expiresAt,
    };
  }

  async deleteUserEmailTokens(
    userId: string,
    purpose: EmailTokenPurpose,
  ): Promise<void> {
    await this.emailTokens.delete({ userId, purpose });
  }
}
