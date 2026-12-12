import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Clock } from '../time/clock.js';
import { Product } from './product.entity.js';
import { type ProductInfo, ProductLookup } from './product-lookup.js';

/** How long a looked-up product is reused before asking the database again. */
const CACHE_DAYS = 30;

/** Barcode → product, through a cache in our own database. */
@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    private readonly lookup: ProductLookup,
    private readonly clock: Clock,
  ) {}

  async find(barcode: string): Promise<ProductInfo | null> {
    const cached = await this.products.findOneBy({ barcode });
    const fresh =
      cached &&
      this.clock.now().getTime() - cached.fetchedAt.getTime() <
        CACHE_DAYS * 86_400_000;
    if (cached && fresh) return toInfo(cached);

    const found = await this.lookup.find(barcode);
    if (found) {
      await this.products.upsert({ ...found, fetchedAt: this.clock.now() }, [
        'barcode',
      ]);
    }
    return found;
  }
}

const toInfo = (p: Product): ProductInfo => ({
  barcode: p.barcode,
  name: p.name,
  brand: p.brand,
  servingGrams: p.servingGrams,
  calories: p.calories,
  protein: p.protein,
  carbs: p.carbs,
  fat: p.fat,
});
