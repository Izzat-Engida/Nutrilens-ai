import {
  type MiddlewareConsumer,
  Module,
  type NestModule,
} from '@nestjs/common';
import { AuthenticationModule } from '@nestjs/authentication';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { AuthModule } from './auth/auth.module.js';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware.js';
import { TimeZoneMiddleware } from './common/middleware/time-zone.middleware.js';
import { createValidationPipe } from './common/pipes/validation.pipe.js';
import { type Env, parseEnv } from './config/env.js';
import { DatabaseModule } from './database/database.module.js';
import { FoodAnalysisModule } from './food-analysis/food-analysis.module.js';
import { FoodsModule } from './foods/foods.module.js';
import { HealthModule } from './health/health.module.js';
import { MealsModule } from './meals/meals.module.js';
import { NutritionModule } from './nutrition/nutrition.module.js';
import { ProfileModule } from './profile/profile.module.js';
import { RateLimitModule } from './rate-limit/rate-limit.module.js';
import { RecommendationsModule } from './recommendations/recommendations.module.js';
import { TrackingModule } from './tracking/tracking.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: parseEnv }),
    DatabaseModule,

    // Puts every route behind sign-in (global guard); @Public() opens one.
    // Our provider, stores and reset handler live in AuthModule.
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        accessToken: {
          key: config.get('JWT_ACCESS_SECRET', { infer: true }),
          ttl: config.get('JWT_ACCESS_TTL', { infer: true }),
        },
        refreshToken: {
          ttl: config.get('JWT_REFRESH_TTL', { infer: true }),
          absoluteTtl: config.get('JWT_REFRESH_ABSOLUTE_TTL', { infer: true }),
        },
        passwordReset: {
          url: config.get('PASSWORD_RESET_URL', { infer: true }),
          ttl: '1h',
        },
      }),
    }),
    // After AuthenticationModule, so limits count per signed-in user.
    RateLimitModule,

    HealthModule,
    UsersModule,
    AuthModule,
    ProfileModule,
    MealsModule,
    NutritionModule,
    TrackingModule,
    FoodsModule,
    FoodAnalysisModule,
    RecommendationsModule,
  ],
  providers: [
    // Registered as providers (not app.useGlobal*) so e2e tests get them too.
    { provide: APP_PIPE, useFactory: createValidationPipe },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(RequestIdMiddleware, TimeZoneMiddleware)
      .forRoutes('{*path}');
  }
}
