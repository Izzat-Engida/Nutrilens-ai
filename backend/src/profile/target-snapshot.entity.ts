import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { User } from '../users/user.entity.js';

/**
 * The daily targets from a given local day on, until the next row. Written
 * whenever something that changes the targets is saved (the profile, or a
 * weigh-in that moves the profile's weight), so past days keep the targets
 * they had at the time.
 */
@Entity('daily_targets')
@Unique(['userId', 'fromDate'])
export class TargetSnapshot {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  /** The user's local day these targets start on, `YYYY-MM-DD`. */
  @Column({ name: 'from_date', type: 'varchar', length: 10 })
  fromDate: string;

  @Column({ type: 'integer' })
  calories: number;

  @Column({ type: 'integer' })
  protein: number;

  @Column({ type: 'integer' })
  carbs: number;

  @Column({ type: 'integer' })
  fat: number;
}
