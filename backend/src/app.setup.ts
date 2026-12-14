import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { API_DOCS_PATH, API_PREFIX } from './common/constants.js';

export async function configureApp(app: INestApplication): Promise<void> {
  app.setGlobalPrefix(API_PREFIX);
  app.use(cookieParser());

  // CORS лише для перелічених у CORS_ORIGINS адрес (потрібен для,
  // напр., інших Vercel-превʼю); cookie віддаємо тільки same-site клієнтам
  const configService = app.get(ConfigService);
  const corsOrigins = (configService.get<string>('CORS_ORIGINS') ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (corsOrigins.length > 0) {
    app.enableCors({ origin: corsOrigins, credentials: true });
  }

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('PhotoShare API')
    .setDescription('API платформи для обміну світлинами PhotoShare')
    .setVersion('0.1.0')
    .addCookieAuth('access_token')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup(API_DOCS_PATH, app, document);
}
