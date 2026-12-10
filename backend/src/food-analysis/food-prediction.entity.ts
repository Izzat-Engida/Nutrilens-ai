import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { FoodAnalysis } from './food-analysis.entity.js';

/** One guess for a scan, best first (`rank` 0). */
@Entity('food_predictions')
@Index(['analysisId'])
export class FoodPrediction {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'analysis_id', type: 'integer' })
  analysisId: number;

  @ManyToOne(() => FoodAnalysis, (analysis) => analysis.predictions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'analysis_id' })
  analysis?: Relation<FoodAnalysis>;

  @Column({ type: 'varchar', length: 100 })
  label: string;

  /** 0–1 */
  @Column({ type: 'real' })
  confidence: number;

  @Column({ type: 'integer' })
  rank: number;
}
