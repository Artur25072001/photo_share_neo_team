import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await configureApp(app);

  const configService = app.get(ConfigService);
  const rawPort = configService.get('PORT');
  const port = rawPort ? Number(rawPort) : 3000;

  await app.listen(port);
  console.log(
    `PhotoShare API: http://localhost:${port}/api (docs: http://localhost:${port}/api/docs)`,
  );
}

await bootstrap();
