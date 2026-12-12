import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MealItem } from '../meals/meal-item.entity.js';
import { Meal } from '../meals/meal.entity.js';
import { Profile } from '../profile/profile.entity.js';
import { TargetSnapshot } from '../profile/target-snapshot.entity.js';
import { TimeModule } from '../time/time.module.js';
import { NutritionController } from './nutrition.controller.js';
import { NutritionService } from './nutrition.service.js';

/**
 * Reads the meals and profile tables (registered here rather than importing
 * those feature modules, which would couple them).
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([Meal, MealItem, Profile, TargetSnapshot]),
    TimeModule,
  ],
  controllers: [NutritionController],
  providers: [NutritionService],
  // Recommendations read today's totals through the service.
  exports: [NutritionService],
})
export class NutritionModule {}
