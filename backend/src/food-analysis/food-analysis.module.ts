import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createGeminiClient } from '../ai/gemini-client.js';
import { type Env, foodRecognizerFor } from '../config/env.js';
import { FoodsModule } from '../foods/foods.module.js';
import { FoodsService } from '../foods/foods.service.js';
import { ProductsModule } from '../products/products.module.js';
import { StorageModule } from '../storage/storage.module.js';
import { TimeModule } from '../time/time.module.js';
import { FoodAnalysisItem } from './food-analysis-item.entity.js';
import { FoodAnalysisController } from './food-analysis.controller.js';
import { FoodAnalysis } from './food-analysis.entity.js';
import { FoodAnalysisService } from './food-analysis.service.js';
import { FoodRecognizer } from './food-recognizer.js';
import { GeminiFoodRecognizer } from './gemini-food-recognizer.js';
import { ScanPhotoCleanupService } from './scan-photo-cleanup.service.js';
import { StandInFoodRecognizer } from './stand-in-food-recognizer.js';

/**
 * How long one Gemini call may take before the scan is saved as failed
 * (busy). Free-tier answers usually take 10–20 s, more under load.
 */
const GEMINI_TIMEOUT_MS = 45_000;

@Module({
  imports: [
    TypeOrmModule.forFeature([FoodAnalysis, FoodAnalysisItem]),
    FoodsModule,
    ProductsModule,
    StorageModule,
    TimeModule,
  ],
  controllers: [FoodAnalysisController],
  providers: [
    FoodAnalysisService,
    ScanPhotoCleanupService,
    {
      provide: FoodRecognizer,
      inject: [ConfigService, FoodsService],
      useFactory: (config: ConfigService<Env, true>, foods: FoodsService) => {
        const env = {
          FOOD_RECOGNIZER: config.get('FOOD_RECOGNIZER', { infer: true }),
          GEMINI_API_KEY: config.get('GEMINI_API_KEY', { infer: true }),
        };
        if (foodRecognizerFor(env) === 'stand-in' || !env.GEMINI_API_KEY) {
          return new StandInFoodRecognizer(foods);
        }
        return new GeminiFoodRecognizer(
          createGeminiClient(env.GEMINI_API_KEY, GEMINI_TIMEOUT_MS),
          config.get('GEMINI_MODEL', { infer: true }),
          foods,
        );
      },
    },
  ],
})
export class FoodAnalysisModule {}
