import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { Meal } from './meal.entity.js';

/**
 * One food in a meal, with the nutrition the app worked out for its portion
 * (the app knows the per-100 g values and the portion the user chose).
 */
@Entity('meal_items')
@Index(['mealId'])
export class MealItem {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'meal_id', type: 'integer' })
  mealId: number;

  @ManyToOne(() => Meal, (meal) => meal.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'meal_id' })
  // Relation<> keeps decorator metadata from referencing Meal (the two files import each other).
  meal?: Relation<Meal>;

  @Column({ name: 'food_name', type: 'varchar', length: 100 })
  foodName: string;

  @Column({ type: 'real' })
  quantity: number;

  /** g, serving, piece, cup, … */
  @Column({ type: 'varchar', length: 20 })
  unit: string;

  @Column({ type: 'real' })
  calories: number;

  @Column({ type: 'real' })
  protein: number;

  @Column({ type: 'real' })
  carbohydrates: number;

  @Column({ type: 'real' })
  fat: number;
}
