import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity.js';
import { MealItem } from './meal-item.entity.js';

/**
 * A logged meal. `localDate` is the user's calendar day the meal belongs to,
 * worked out from `consumedAt` in their time zone when it is saved, so a meal
 * at 00:30 in Addis Ababa counts for that day, not the previous UTC one.
 */
@Entity('meals')
@Index(['userId', 'localDate'])
export class Meal {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  /** breakfast | lunch | dinner | snack */
  @Column({ name: 'meal_type', type: 'varchar', length: 16 })
  mealType: string;

  @Column({ name: 'consumed_at', type: Date })
  consumedAt: Date;

  /** `YYYY-MM-DD` in the user's time zone. */
  @Column({ name: 'local_date', type: 'varchar', length: 10 })
  localDate: string;

  @Column({ type: 'varchar', length: 500, default: '' })
  notes: string;

  @OneToMany(() => MealItem, (item) => item.meal)
  items: Relation<MealItem>[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
