import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FoodsModule } from '../foods/foods.module.js';
import { StorageModule } from '../storage/storage.module.js';
import { FoodAnalysisController } from './food-analysis.controller.js';
import { FoodAnalysis } from './food-analysis.entity.js';
import { FoodAnalysisService } from './food-analysis.service.js';
import { FoodPrediction } from './food-prediction.entity.js';
import { FoodRecognizer } from './food-recognizer.js';
import { StandInFoodRecognizer } from './stand-in-food-recognizer.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([FoodAnalysis, FoodPrediction]),
    FoodsModule,
    StorageModule,
  ],
  controllers: [FoodAnalysisController],
  providers: [
    FoodAnalysisService,
    // Swap for a real model here; nothing else changes.
    { provide: FoodRecognizer, useClass: StandInFoodRecognizer },
  ],
})
export class FoodAnalysisModule {}
