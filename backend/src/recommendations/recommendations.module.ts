import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MealItem } from '../meals/meal-item.entity.js';
import { Meal } from '../meals/meal.entity.js';
import { NutritionModule } from '../nutrition/nutrition.module.js';
import { Profile } from '../profile/profile.entity.js';
import { TimeModule } from '../time/time.module.js';
import { WeightEntry } from '../tracking/weight-entry.entity.js';
import { RecommendationEngine } from './recommendation-engine.js';
import { Recommendation } from './recommendation.entity.js';
import { RecommendationsController } from './recommendations.controller.js';
import { RecommendationsService } from './recommendations.service.js';
import { RuleBasedEngine } from './rule-based-engine.js';

@Module({
  imports: [
    // Reads meals, weigh-ins and the profile to build the snapshot.
    TypeOrmModule.forFeature([
      Recommendation,
      Meal,
      MealItem,
      WeightEntry,
      Profile,
    ]),
    NutritionModule,
    TimeModule,
  ],
  controllers: [RecommendationsController],
  providers: [
    RecommendationsService,
    // Swap for a model-based engine here; nothing else changes.
    { provide: RecommendationEngine, useClass: RuleBasedEngine },
  ],
})
export class RecommendationsModule {}
