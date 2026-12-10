import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { Env } from '../config/env.js';
import { databaseOptions } from './database-options.js';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        ...databaseOptions({
          NODE_ENV: config.get('NODE_ENV', { infer: true }),
          PORT: config.get('PORT', { infer: true }),
          DB_TYPE: config.get('DB_TYPE', { infer: true }),
          DATABASE_FILE: config.get('DATABASE_FILE', { infer: true }),
          DATABASE_URL: config.get('DATABASE_URL', { infer: true }),
          CORS_ORIGINS: config.get('CORS_ORIGINS', { infer: true }),
          DEFAULT_TIME_ZONE: config.get('DEFAULT_TIME_ZONE', { infer: true }),
        }),
        // Entities register themselves through TypeOrmModule.forFeature() in each feature module.
        autoLoadEntities: true,
      }),
    }),
  ],
})
export class DatabaseModule {}
