import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { Env } from '../config/env.js';
import { TimeModule } from '../time/time.module.js';
import { OpenFoodFactsLookup } from './open-food-facts.lookup.js';
import { Product } from './product.entity.js';
import { ProductLookup } from './product-lookup.js';
import { ProductsService } from './products.service.js';
import { StandInProductLookup } from './stand-in.lookup.js';

/** Packaged food by barcode (Open Food Facts, cached). */
@Module({
  imports: [TypeOrmModule.forFeature([Product]), TimeModule],
  providers: [
    ProductsService,
    {
      provide: ProductLookup,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        config.get('PRODUCT_LOOKUP', { infer: true }) === 'stand-in'
          ? new StandInProductLookup()
          : new OpenFoodFactsLookup(
              config.get('OPEN_FOOD_FACTS_URL', { infer: true }),
              config.get('OPEN_FOOD_FACTS_USER_AGENT', { infer: true }),
            ),
    },
  ],
  exports: [ProductsService],
})
export class ProductsModule {}
