import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { getAppEnv } from './config/env';

async function bootstrap() {
  const env = getAppEnv();
  const app = await NestFactory.create(AppModule, {
    logger:
      env.NODE_ENV === 'production'
        ? ['error', 'warn', 'log']
        : ['error', 'warn', 'log', 'debug'],
  });

  app.setGlobalPrefix('api/v1');

  const origins = env.API_CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: origins.length > 0 ? origins : true,
    credentials: true,
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Idempotency-Key',
      'X-Tenant-Id',
    ],
    exposedHeaders: ['X-Idempotency-Replayed'],
  });

  app.enableShutdownHooks();

  await app.listen(env.API_PORT);
  Logger.log(
    JSON.stringify({
      event: 'api_started',
      port: env.API_PORT,
      prefix: '/api/v1',
    }),
    'Bootstrap',
  );
}

void bootstrap();
