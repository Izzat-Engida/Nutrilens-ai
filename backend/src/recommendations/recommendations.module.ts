import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createGeminiClient } from '../ai/gemini-client.js';
import { type Env, tipsEngineFor } from '../config/env.js';
import { MealItem } from '../meals/meal-item.entity.js';
import { Meal } from '../meals/meal.entity.js';
import { NutritionModule } from '../nutrition/nutrition.module.js';
import { Profile } from '../profile/profile.entity.js';
import { TimeModule } from '../time/time.module.js';
import { WeightEntry } from '../tracking/weight-entry.entity.js';
import { GeminiRecommendationEngine } from './gemini-engine.js';
import { RecommendationEngine } from './recommendation-engine.js';
import { Recommendation } from './recommendation.entity.js';
import { RecommendationsController } from './recommendations.controller.js';
import { RecommendationsService } from './recommendations.service.js';
import { RuleBasedEngine } from './rule-based-engine.js';

/**
 * How long tips may take before the rule-based ones are used. Text answers on
 * the free tier usually take 5–8 s.
 */
const TIPS_TIMEOUT_MS = 20_000;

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
    RuleBasedEngine,
    {
      // Gemini when a key is set, with the rules as its fallback.
      provide: RecommendationEngine,
      inject: [ConfigService, RuleBasedEngine],
      useFactory: (
        config: ConfigService<Env, true>,
        rules: RuleBasedEngine,
      ) => {
        const env = {
          TIPS_ENGINE: config.get('TIPS_ENGINE', { infer: true }),
          GEMINI_API_KEY: config.get('GEMINI_API_KEY', { infer: true }),
        };
        if (tipsEngineFor(env) === 'rules' || !env.GEMINI_API_KEY) return rules;
        return new GeminiRecommendationEngine(
          createGeminiClient(env.GEMINI_API_KEY, TIPS_TIMEOUT_MS),
          config.get('GEMINI_MODEL', { infer: true }),
          rules,
        );
      },
    },
  ],
})
export class RecommendationsModule {}
