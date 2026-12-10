import {
  type MiddlewareConsumer,
  Module,
  type NestModule,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { HttpExceptionFilter } from './common/filters/http-exception.filter.js';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware.js';
import { TimeZoneMiddleware } from './common/middleware/time-zone.middleware.js';
import { createValidationPipe } from './common/pipes/validation.pipe.js';
import { parseEnv } from './config/env.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: parseEnv }),
    DatabaseModule,
    HealthModule,
    // Feature modules are added phase by phase (docs/backend-plan.md §6).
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
