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

/** Where an item's nutrition comes from: the food table, the recogniser's estimate, or a product's label. */
export type NutritionSource = 'food_table' | 'ai' | 'barcode';

/** One food in a scanned meal, with its portion and nutrition. */
@Entity('food_analysis_items')
@Index(['analysisId'])
export class FoodAnalysisItem {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'analysis_id', type: 'integer' })
  analysisId: number;

  @ManyToOne(() => FoodAnalysis, (analysis) => analysis.items, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'analysis_id' })
  analysis?: Relation<FoodAnalysis>;

  /** Order on the plate, 0 first. */
  @Column({ type: 'integer' })
  position: number;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  /** 0–1 from the recogniser; null for a food the user added. */
  @Column({ type: 'real', nullable: true })
  confidence: number | null;

  @Column({ type: 'real' })
  grams: number;

  @Column({ type: 'real' })
  calories: number;

  @Column({ type: 'real' })
  protein: number;

  @Column({ type: 'real' })
  carbohydrates: number;

  @Column({ type: 'real' })
  fat: number;

  @Column({ name: 'nutrition_source', type: 'varchar', length: 16 })
  nutritionSource: NutritionSource;

  /** Other foods it could be, as a JSON array of names (text, for SQLite and Postgres). */
  @Column({ type: 'text', default: '[]' })
  alternatives: string;
}
