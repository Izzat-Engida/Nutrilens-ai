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
} from 'typeorm';
import { User } from '../users/user.entity.js';
import { FoodPrediction } from './food-prediction.entity.js';

/**
 * One scanned photo: what the recogniser thought it was, then what the user
 * confirmed. Nutrition is filled in on confirm, from the food table.
 */
@Entity('food_analyses')
@Index(['userId', 'createdAt'])
export class FoodAnalysis {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', type: 'integer' })
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  /** completed | failed | confirmed */
  @Column({ type: 'varchar', length: 16 })
  status: string;

  /** Key in ImageStorage. */
  @Column({ name: 'image_path', type: 'varchar', length: 255, nullable: true })
  imagePath: string | null;

  @Column({ name: 'detected_food', type: 'varchar', length: 100, default: '' })
  detectedFood: string;

  /** 0–1, for the detected food; null when nothing was recognised. */
  @Column({ type: 'real', nullable: true })
  confidence: number | null;

  @Column({ name: 'estimated_portion_grams', type: 'real', nullable: true })
  estimatedPortionGrams: number | null;

  @Column({ type: 'real', nullable: true })
  calories: number | null;

  @Column({ type: 'real', nullable: true })
  protein: number | null;

  @Column({ type: 'real', nullable: true })
  carbohydrates: number | null;

  @Column({ type: 'real', nullable: true })
  fat: number | null;

  @OneToMany(() => FoodPrediction, (prediction) => prediction.analysis)
  predictions: Relation<FoodPrediction>[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
