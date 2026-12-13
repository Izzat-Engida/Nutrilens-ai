import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  /** Stored trimmed and lowercased, so lookups and the unique index ignore case. */
  @Column({ type: 'varchar', length: 254, unique: true })
  email: string;

  /** The Clerk user this account belongs to (`user_…`); null until their first sign-in through Clerk. */
  @Index('IDX_users_clerk_user_id', { unique: true })
  @Column({
    name: 'clerk_user_id',
    type: 'varchar',
    length: 64,
    nullable: true,
  })
  clerkUserId: string | null;

  /**
   * Unused since sign-in moved to Clerk (2026-12-13): empty for new accounts.
   * Kept so the old migration's NOT NULL column needs no SQLite table rebuild.
   * Never loaded unless asked for.
   */
  @Column({
    name: 'password_hash',
    type: 'varchar',
    length: 255,
    select: false,
  })
  passwordHash: string;

  @Column({ name: 'first_name', type: 'varchar', length: 100, default: '' })
  firstName: string;

  @Column({ name: 'last_name', type: 'varchar', length: 100, default: '' })
  lastName: string;

  /** IANA zone last reported by the app; decides which day a meal belongs to. */
  @Column({ name: 'time_zone', type: 'varchar', length: 64, nullable: true })
  timeZone: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
