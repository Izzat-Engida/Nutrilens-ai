import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/**
 * A packaged product looked up by barcode, kept so the same barcode doesn't
 * go out to Open Food Facts again for a while. Nutrition is per 100 g.
 */
@Entity('products')
export class Product {
  /** EAN-13, EAN-8, UPC-A or UPC-E digits. */
  @PrimaryColumn({ type: 'varchar', length: 14 })
  barcode: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  brand: string | null;

  /** One serving as printed on the pack; null when the pack doesn't say. */
  @Column({ name: 'serving_grams', type: 'real', nullable: true })
  servingGrams: number | null;

  @Column({ type: 'real' })
  calories: number;

  @Column({ type: 'real' })
  protein: number;

  @Column({ type: 'real' })
  carbs: number;

  @Column({ type: 'real' })
  fat: number;

  @UpdateDateColumn({ name: 'fetched_at' })
  fetchedAt: Date;
}
