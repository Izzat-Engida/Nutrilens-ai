import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity.js';

/** How much a user drank on one local day: a running total, one row per day. */
@Entity('water_days')
@Unique(['userId', 'date'])
export class WaterDay {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  /** The user's local calendar day, `YYYY-MM-DD`. */
  @Column({ type: 'varchar', length: 10 })
  date: string;

  @Column({ name: 'total_ml', type: 'integer' })
  totalMl: number;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
