import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/**
 * A food with typical nutrition per 100 g (home-style preparations, rounded:
 * estimates the user can adjust). Seeded from the app's table
 * (app/src/store/utils/foodNutrition.ts); Ethiopian dishes are first-class.
 */
@Entity('foods')
export class Food {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 100, unique: true })
  name: string;

  /**
   * Other names, normalized (lowercase, single spaces), as a JSON array in a
   * text column so SQLite and Postgres match: `["shiro"]`.
   */
  @Column({ type: 'text', default: '[]' })
  aliases: string;

  /** A typical single serving, the starting portion. */
  @Column({ name: 'serving_grams', type: 'real' })
  servingGrams: number;

  @Column({ type: 'real' })
  calories: number;

  @Column({ type: 'real' })
  protein: number;

  @Column({ type: 'real' })
  carbs: number;

  @Column({ type: 'real' })
  fat: number;

  @Column({ name: 'is_ethiopian', type: 'boolean', default: false })
  isEthiopian: boolean;
}
