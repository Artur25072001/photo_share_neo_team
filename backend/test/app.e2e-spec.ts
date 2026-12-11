import 'dotenv/config';
import { Test, type TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

/**
 * Базова конфігурація API: префікс /api, Swagger, ValidationPipe.
 * Потрібна база даних: міграції застосовуються автоматично.
 */
describe.skipIf(!process.env.DATABASE_URL)(
  'App (e2e): базова конфігурація API',
  () => {
    let app: INestApplication<App>;

    beforeAll(async () => {
      const moduleFixture: TestingModule = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

      app = moduleFixture.createNestApplication();
      await configureApp(app);
      await app.init();
      // Міграції застосовуються ідентично продакшену (synchronize вимкнено).
      await app.get(DataSource).runMigrations();
    });

    it('GET /api повертає опис API', () =>
      request(app.getHttpServer()).get('/api').expect(200).expect({
        message: 'PhotoShare API',
        docs: '/api/docs',
      }));

    it('маршрути за межами /api віддають 404', () =>
      request(app.getHttpServer()).get('/').expect(404));

    it('GET /api/docs відкриває Swagger UI', () =>
      request(app.getHttpServer()).get('/api/docs').expect(200));

    it('GET /api/docs-json описує auth та users', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/docs-json')
        .expect(200);
      expect(Object.keys(res.body.paths)).toEqual(
        expect.arrayContaining([
          '/api/auth/register',
          '/api/auth/login',
          '/api/users/me',
        ]),
      );
    });

    it('зайві поля у запиті відхиляються з 400 (ValidationPipe)', () =>
      request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          name: 'Е2Е Лишнє',
          username: 'extra_field_user',
          email: 'extra-field@example.com',
          password: 'Password123',
          hackerField: 'must be rejected',
        })
        .expect(400));

    afterAll(async () => {
      await app.close();
    });
  },
);
