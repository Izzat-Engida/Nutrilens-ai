import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

/*
 * Tables behind @nestjs/authentication's stores (TypeOrmAuthStore).
 * User ids are strings here because that is the package's contract; they are
 * our numeric user ids as text. Times use `type: Date`, which TypeORM maps to
 * each database's own date-time type (SQLite datetime, Postgres timestamp).
 */

/** One refresh token, stored by the SHA-256 of the token (never the token). */
@Entity('auth_refresh_tokens')
@Index(['familyId'])
@Index(['userId'])
export class RefreshTokenRow {
  @PrimaryColumn({ type: 'varchar', length: 128 })
  id: string;

  @Column({ name: 'family_id', type: 'varchar', length: 128 })
  familyId: string;

  @Column({ name: 'user_id', type: 'varchar', length: 128 })
  userId: string;

  @Column({ name: 'created_at', type: Date })
  createdAt: Date;

  @Column({ name: 'expires_at', type: Date })
  expiresAt: Date;

  @Column({ name: 'family_expires_at', type: Date })
  familyExpiresAt: Date;

  @Column({ name: 'used_at', type: Date, nullable: true })
  usedAt: Date | null;

  /** JSON text: the sign-in's claims (`amr`, `auth_time`). Text, not a JSON column, so SQLite and Postgres match. */
  @Column({ type: 'text', nullable: true })
  claims: string | null;
}

/**
 * A revoked sign-in (token family). Kept separately from the tokens so a
 * revocation also covers tokens of the family saved after it. Deleted with
 * the family's tokens once the family is past its absolute lifetime.
 */
@Entity('auth_revoked_token_families')
export class RevokedTokenFamilyRow {
  @PrimaryColumn({ name: 'family_id', type: 'varchar', length: 128 })
  familyId: string;
}

/** A password reset (or email verification) link, by the SHA-256 of its token. */
@Entity('auth_email_tokens')
@Index(['userId', 'purpose'])
@Index(['expiresAt'])
export class EmailTokenRow {
  @PrimaryColumn({ type: 'varchar', length: 128 })
  id: string;

  @Column({ type: 'varchar', length: 32 })
  purpose: string;

  @Column({ name: 'user_id', type: 'varchar', length: 128 })
  userId: string;

  @Column({ type: 'varchar', length: 254 })
  email: string;

  @Column({ type: 'varchar', length: 128, nullable: true })
  fingerprint: string | null;

  @Column({ name: 'created_at', type: Date })
  createdAt: Date;

  @Column({ name: 'expires_at', type: Date })
  expiresAt: Date;
}
