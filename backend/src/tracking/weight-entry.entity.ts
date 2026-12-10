import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { User } from '../users/user.entity.js';

/**
 * One weigh-in per user per day. Logging again on the same day replaces that
 * day's weight (the unique index makes it an upsert). Written by the profile
 * (onboarding, weight changes) and by the tracking routes (phase 5).
 */
@Entity('weight_entries')
@Unique(['userId', 'date'])
export class WeightEntry {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ name: 'weight_kg', type: 'real' })
  weightKg: number;

  /** The user's local calendar day, `YYYY-MM-DD`. */
  @Column({ type: 'varchar', length: 10 })
  date: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
