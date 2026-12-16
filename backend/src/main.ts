import { ConsoleLogger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import type { Env } from './config/env.js';

const production = process.env.NODE_ENV === 'production';

const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  // JSON lines in production for the log collector; readable lines in development.
  logger: new ConsoleLogger({
    json: production,
    logLevels: production
      ? ['log', 'warn', 'error', 'fatal']
      : ['log', 'warn', 'error', 'fatal', 'debug'],
    redact: [
      'password',
      'password_confirmation',
      'authorization',
      'refresh',
      'access',
    ],
  }),
});
configureApp(app);

const port = app
  .get<ConfigService<Env, true>>(ConfigService)
  .get('PORT', { infer: true });
// Keep idle connections open longer than the platform's proxy does (Render,
// a load balancer), or it reuses one Node already closed and answers 502.
const server = app.getHttpServer();
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;
await app.listen(port, '0.0.0.0');
