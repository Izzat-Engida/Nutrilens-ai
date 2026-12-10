import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import type { Env } from './config/env.js';


export const configureApp = (app: NestExpressApplication) => {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  // Every route lives under /api (matching the app's URLs); probes stay at the root.
  app.setGlobalPrefix('api', { exclude: ['health', 'ready'] });

  app.use(helmet());
  app.enableCors({ origin: config.get('CORS_ORIGINS', { infer: true }) });
  app.set('trust proxy', 1);
  app.enableShutdownHooks();

  if (config.get('NODE_ENV', { infer: true }) !== 'production') {
    const document = () =>
      SwaggerModule.createDocument(
        app,
        new DocumentBuilder()
          .setTitle('NutriLens API')
          .setVersion('0.1.0')
          .addBearerAuth()
          .build(),
      );
    SwaggerModule.setup('api/docs', app, document);
  }

  return app;
};
