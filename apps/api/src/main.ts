import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { buildCorsOptions } from './config/cors';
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
  app.enableCors(buildCorsOptions(env.API_CORS_ORIGINS));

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
