import 'dotenv/config';
import { Test, type TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { CloudinaryService } from '../src/cloudinary/cloudinary.service.js';
import { User, UserRole } from '../src/users/user.entity.js';
import {
  fakeCloudinaryService,
  makeCredentials,
  registerAndLogin,
  suffix,
  uploadPhoto,
} from './helpers.js';

/**
 * Користувачі: редагування власного профілю, публічний профіль
 * і бан/розбан адміністратором.
 */
describe.skipIf(!process.env.DATABASE_URL)('Users (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  const s = suffix();

  const annaCredentials = makeCredentials('ProfAnna', s);
  const bohdanCredentials = makeCredentials('ProfBohdan', s);

  let anna = { id: '', cookie: '' };
  let bohdan = { id: '', cookie: '' };
  let annaUsername = '';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(CloudinaryService)
      .useValue(fakeCloudinaryService())
      .compile();

    app = moduleFixture.createNestApplication();
    await configureApp(app);
    await app.init();
    dataSource = app.get(DataSource);
    await dataSource.runMigrations();

    anna = await registerAndLogin(app.getHttpServer(), annaCredentials);
    bohdan = await registerAndLogin(app.getHttpServer(), bohdanCredentials);
    // на порожній базі перший користувач стає admin — робимо ролі явними
    const usersRepo = dataSource.getRepository(User);
    await usersRepo.update({ id: anna.id }, { role: UserRole.User });
    await usersRepo.update({ id: bohdan.id }, { role: UserRole.User });
  });

  it('PUT /api/users/me змінює імʼя та username', async () => {
    const newUsername = `anna_${s}`.slice(0, 20);
    const res = await request(app.getHttpServer())
      .put('/api/users/me')
      .set('Cookie', anna.cookie)
      .send({ name: 'Анна Нове', username: newUsername })
      .expect(200);

    expect(res.body.name).toBe('Анна Нове');
    expect(res.body.username).toBe(newUsername);
    annaUsername = newUsername;
  });

  it('PUT /api/users/me з зайнятим username — 409', () =>
    request(app.getHttpServer())
      .put('/api/users/me')
      .set('Cookie', anna.cookie)
      .send({ username: bohdanCredentials.username })
      .expect(409));

  it('PUT /api/users/me не приймає role (400) і isActive (400)', async () => {
    await request(app.getHttpServer())
      .put('/api/users/me')
      .set('Cookie', anna.cookie)
      .send({ role: 'admin' })
      .expect(400);

    await request(app.getHttpServer())
      .put('/api/users/me')
      .set('Cookie', anna.cookie)
      .send({ isActive: false })
      .expect(400);
  });

  it('GET /api/users/me продовжує працювати і не конфліктує з :username', () =>
    request(app.getHttpServer())
      .get('/api/users/me')
      .set('Cookie', anna.cookie)
      .expect(200));

  it('GET /api/users/:username — публічний профіль без email та passwordHash', async () => {
    await uploadPhoto(app.getHttpServer(), anna.cookie, {
      description: 'Фото Анни',
    }).expect(201);

    const res = await request(app.getHttpServer())
      .get(`/api/users/${annaUsername.toUpperCase()}`)
      .expect(200);

    expect(res.body.username).toBe(annaUsername);
    expect(res.body.name).toBe('Анна Нове');
    expect(res.body.photoCount).toBe(1);
    expect(res.body.photos).toHaveLength(1);
    expect(res.body).not.toHaveProperty('email');
    expect(res.body).not.toHaveProperty('passwordHash');
    expect(res.body).not.toHaveProperty('role');
    expect(res.body).not.toHaveProperty('isActive');
  });

  it('GET /api/users/:username неіснуючого — 404', () =>
    request(app.getHttpServer())
      .get(`/api/users/nobody_${s}`)
      .expect(404));

  it('PATCH status недоступний без авторизації (401) і не-адміну (403)', async () => {
    await request(app.getHttpServer())
      .patch(`/api/users/${bohdan.id}/status`)
      .send({ isActive: false })
      .expect(401);

    await request(app.getHttpServer())
      .patch(`/api/users/${anna.id}/status`)
      .set('Cookie', bohdan.cookie)
      .send({ isActive: false })
      .expect(403);
  });

  it('адмін банить користувача: вхід 403, старий токен 401, розбан виправляє', async () => {
    await dataSource
      .getRepository(User)
      .update({ id: anna.id }, { role: UserRole.Admin });

    const ban = await request(app.getHttpServer())
      .patch(`/api/users/${bohdan.id}/status`)
      .set('Cookie', anna.cookie)
      .send({ isActive: false })
      .expect(200);
    expect(ban.body.isActive).toBe(false);

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: bohdanCredentials.email, password: bohdanCredentials.password })
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/users/me')
      .set('Cookie', bohdan.cookie)
      .expect(401);

    const unban = await request(app.getHttpServer())
      .patch(`/api/users/${bohdan.id}/status`)
      .set('Cookie', anna.cookie)
      .send({ isActive: true })
      .expect(200);
    expect(unban.body.isActive).toBe(true);

    const relogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: bohdanCredentials.email,
        password: bohdanCredentials.password,
      })
      .expect(200);
    bohdan.cookie = (relogin.headers['set-cookie'] as string[])[0].split(';')[0];
  });

  it('адмін не може змінити власний статус (400)', () =>
    request(app.getHttpServer())
      .patch(`/api/users/${anna.id}/status`)
      .set('Cookie', anna.cookie)
      .send({ isActive: false })
      .expect(400));

  it('PATCH status неіснуючого користувача — 404', () =>
    request(app.getHttpServer())
      .patch('/api/users/00000000-0000-0000-0000-000000000000/status')
      .set('Cookie', anna.cookie)
      .send({ isActive: false })
      .expect(404));

  afterAll(async () => {
    await app.close();
  });
});