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
import { FoodAnalysisItem } from './food-analysis-item.entity.js';

export type ScanStatus = 'completed' | 'failed' | 'confirmed';
/** Why a scan has no foods: nothing recognised, the recogniser is busy, or it broke. */
export type ScanFailure = 'unrecognized' | 'busy' | 'error';

/**
 * One meal analysis, from a photo, a description, or both: the foods the
 * recogniser found, then the foods the user confirmed.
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

  @Column({ type: 'varchar', length: 16 })
  status: ScanStatus;

  /** Set when `status` is `failed`. */
  @Column({
    name: 'failure_reason',
    type: 'varchar',
    length: 16,
    nullable: true,
  })
  failureReason: ScanFailure | null;

  /** Key in ImageStorage; null for a scan from a description only. */
  @Column({ name: 'image_path', type: 'varchar', length: 255, nullable: true })
  imagePath: string | null;

  /** The packaged product's barcode, for a scan of one. */
  @Column({ type: 'varchar', length: 14, nullable: true })
  barcode: string | null;

  /** What the user wrote about the meal (the latest hint, after a retry). */
  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;

  @OneToMany(() => FoodAnalysisItem, (item) => item.analysis)
  items: Relation<FoodAnalysisItem>[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
