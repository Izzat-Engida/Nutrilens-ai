import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity.js';

/**
 * Onboarding answers, one row per user (the user id is the key). Enum-like
 * fields are plain strings checked by the DTOs, so SQLite and Postgres match.
 * Weights are always kilograms; `unitSystem` only changes how the app shows them.
 */
@Entity('profiles')
export class Profile {
  @PrimaryColumn({ name: 'user_id', type: 'integer' })
  userId: number;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ type: 'varchar', length: 20 })
  goal: string;

  @Column({ type: 'varchar', length: 10 })
  gender: string;

  @Column({ type: 'integer' })
  age: number;

  @Column({ name: 'height_cm', type: 'real' })
  heightCm: number;

  /** Latest known weight; kept in step with the newest weigh-in. */
  @Column({ name: 'weight_kg', type: 'real' })
  weightKg: number;

  @Column({ name: 'activity_level', type: 'varchar', length: 20 })
  activityLevel: string;

  @Column({ name: 'target_weight_kg', type: 'real' })
  targetWeightKg: number;

  @Column({ type: 'varchar', length: 10 })
  pace: string;

  @Column({
    name: 'unit_system',
    type: 'varchar',
    length: 10,
    default: 'metric',
  })
  unitSystem: string;

  /** Daily water goal in ml set by the user; null = worked out from weight. */
  @Column({ name: 'water_goal_ml', type: 'integer', nullable: true })
  waterGoalMl: number | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
