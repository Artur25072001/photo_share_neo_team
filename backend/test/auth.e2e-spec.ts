import 'dotenv/config';
import { Test, type TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { AUTH_COOKIE_NAME } from '../src/common/constants.js';
import { User } from '../src/users/user.entity.js';

/**
 * Повний потік авторизації: register → login → /users/me → бан.
 * Потрібна база PostgreSQL (DATABASE_URL) та застосовані міграції.
 */
describe.skipIf(!process.env.DATABASE_URL)('Auth (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;

  const suffix = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const credentials = {
    name: 'Е2Е Олена',
    username: `elen_e2e_${suffix}`.slice(0, 20),
    email: `elen.e2e.${suffix}@example.com`,
    password: 'Password123',
  };
  let cookieHeader = '';
  let userId = '';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await configureApp(app);
    await app.init();
    dataSource = app.get(DataSource);
    await dataSource.runMigrations();
  });

  it('GET /api/users/me без cookie — 401', () =>
    request(app.getHttpServer()).get('/api/users/me').expect(401));

  it('POST /api/auth/register створює користувача', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send(credentials)
      .expect(201);

    expect(res.body).toEqual(
      expect.objectContaining({
        username: credentials.username,
        email: credentials.email,
        name: credentials.name,
        isActive: true,
      }),
    );
    expect(res.body).not.toHaveProperty('passwordHash');
    userId = res.body.id;
    expect(userId).toBeTruthy();
  });

  it('повторна реєстрація з тим самим username/email — 409', () =>
    request(app.getHttpServer())
      .post('/api/auth/register')
      .send(credentials)
      .expect(409));

  it('реєстрація з некоректними даними — 400', () =>
    request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        name: 'x',
        username: 'X!',
        email: 'not-an-email',
        password: '123',
      })
      .expect(400));

  it('вхід з невірним паролем — 401', () =>
    request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: credentials.email, password: 'WrongPass1' })
      .expect(401));

  it('вхід виставляє httpOnly-cookie з JWT', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: credentials.email, password: credentials.password })
      .expect(200);

    expect(res.body).not.toHaveProperty('passwordHash');

    const setCookie = res.headers['set-cookie'] as string[];
    const authCookie = setCookie.find((value: string) =>
      value.startsWith(`${AUTH_COOKIE_NAME}=`),
    );
    expect(authCookie).toBeDefined();
    expect(authCookie).toContain('HttpOnly');
    cookieHeader = authCookie!.split(';')[0];
  });

  it('GET /api/users/me з cookie повертає профіль без passwordHash', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/users/me')
      .set('Cookie', cookieHeader)
      .expect(200);

    expect(res.body.id).toBe(userId);
    expect(res.body.username).toBe(credentials.username);
    expect(res.body).not.toHaveProperty('passwordHash');
  });

  it('GET /api/users/me зі зіпсованим cookie — 401', () =>
    request(app.getHttpServer())
      .get('/api/users/me')
      .set('Cookie', `${AUTH_COOKIE_NAME}=not-a-jwt`)
      .expect(401));

  it('logout відкликає токен, очищає cookie; повторний вхід видає новий токен', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: credentials.email, password: credentials.password })
      .expect(200);
    const setCookie = loginRes.headers['set-cookie'] as string[];
    const freshCookie = setCookie
      .find((value: string) => value.startsWith(`${AUTH_COOKIE_NAME}=`))!
      .split(';')[0];

    const logoutRes = await request(app.getHttpServer())
      .post('/api/auth/logout')
      .set('Cookie', freshCookie)
      .expect(204);
    const clearedCookie = (logoutRes.headers['set-cookie'] as string[]).find(
      (value: string) => value.startsWith(`${AUTH_COOKIE_NAME}=`),
    );
    expect(clearedCookie).toBeDefined();

    // старий токен у чорному списку — 401 навіть поки не прострочений
    await request(app.getHttpServer())
      .get('/api/users/me')
      .set('Cookie', freshCookie)
      .expect(401);

    // повторний вхід видає новий токен, який працює
    const reLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: credentials.email, password: credentials.password })
      .expect(200);
    const reLoginCookie = (reLogin.headers['set-cookie'] as string[])
      .find((value: string) => value.startsWith(`${AUTH_COOKIE_NAME}=`))!
      .split(';')[0];
    await request(app.getHttpServer())
      .get('/api/users/me')
      .set('Cookie', reLoginCookie)
      .expect(200);
  });

  it('після бану раніше виданий токен не працює (401), вхід — 403', async () => {
    await dataSource
      .getRepository(User)
      .update({ id: userId }, { isActive: false });

    await request(app.getHttpServer())
      .get('/api/users/me')
      .set('Cookie', cookieHeader)
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: credentials.email, password: credentials.password })
      .expect(403);
  });

  afterAll(async () => {
    await app.close();
  });
});
