import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TimeModule } from '../time/time.module.js';
import { MealItem } from './meal-item.entity.js';
import { Meal } from './meal.entity.js';
import { MealsController } from './meals.controller.js';
import { MealsService } from './meals.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Meal, MealItem]), TimeModule],
  controllers: [MealsController],
  providers: [MealsService],
})
export class MealsModule {}
