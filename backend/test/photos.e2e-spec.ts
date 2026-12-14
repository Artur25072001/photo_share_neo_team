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
 * Світлини: завантаження, список, перегляд, редагування та видалення
 * з перевіркою прав власника і адміністратора.
 * Cloudinary підмінено фейком; потрібна база PostgreSQL з міграціями.
 */
describe.skipIf(!process.env.DATABASE_URL)('Photos (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  const cloudinary = fakeCloudinaryService();
  const s = suffix();

  const ownerCredentials = makeCredentials('PhotoVlad', s);
  const strangerCredentials = makeCredentials('PhotoChuzh', s);
  const adminCredentials = makeCredentials('PhotoAdmin', s);

  let owner = { id: '', cookie: '' };
  let stranger = { id: '', cookie: '' };
  let admin = { id: '', cookie: '' };
  let photoOneId = '';
  let photoTwoId = '';
  let reusedTagId = '';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(CloudinaryService)
      .useValue(cloudinary)
      .compile();

    app = moduleFixture.createNestApplication();
    await configureApp(app);
    await app.init();
    dataSource = app.get(DataSource);
    await dataSource.runMigrations();

    owner = await registerAndLogin(app.getHttpServer(), ownerCredentials);
    stranger = await registerAndLogin(app.getHttpServer(), strangerCredentials);
    admin = await registerAndLogin(app.getHttpServer(), adminCredentials);
    // ролі явно: на порожній базі перший зареєстрований отримує admin,
    // а ці користувачі мають бути рівно user/user/admin
    const usersRepo = dataSource.getRepository(User);
    await usersRepo.update({ id: owner.id }, { role: UserRole.User });
    await usersRepo.update({ id: stranger.id }, { role: UserRole.User });
    await usersRepo.update({ id: admin.id }, { role: UserRole.Admin });
  });

  it('POST /api/photos без cookie — 401', () =>
    request(app.getHttpServer()).post('/api/photos').send({}).expect(401));

  it('POST без файлу — 400', () =>
    request(app.getHttpServer())
      .post('/api/photos')
      .set('Cookie', owner.cookie)
      .field('description', 'без файлу')
      .expect(400));

  it('POST з 6 тегами — 400, файл не завантажується', async () => {
    cloudinary.upload.mockClear();
    await request(app.getHttpServer())
      .post('/api/photos')
      .set('Cookie', owner.cookie)
      .field('tags', 'a')
      .field('tags', 'b')
      .field('tags', 'c')
      .field('tags', 'd')
      .field('tags', 'e')
      .field('tags', 'f')
      .attach('file', Buffer.from('fake-image'), {
        filename: 'photo.png',
        contentType: 'image/png',
      })
      .expect(400);
    expect(cloudinary.upload).not.toHaveBeenCalled();
  });

  it('POST успішно: 201, файл у Cloudinary, запис у базі, теги й автор', async () => {
    const res = await uploadPhoto(app.getHttpServer(), owner.cookie, {
      description: 'Мій сад',
      tags: ['літо', 'сад'],
    }).expect(201);

    expect(res.body.description).toBe('Мій сад');
    expect(res.body.imageUrl).toBe('https://res.example.com/photo_share/e2e.png');
    expect(res.body.urls).toEqual(
      expect.objectContaining({ thumb: expect.any(String), card: expect.any(String), full: expect.any(String) }),
    );
    expect(res.body.tags).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'літо' }),
        expect.objectContaining({ name: 'сад' }),
      ]),
    );
    expect(res.body.author).toEqual(
      expect.objectContaining({ username: ownerCredentials.username }),
    );
    expect(res.body).not.toHaveProperty('passwordHash');
    expect(cloudinary.upload).toHaveBeenCalled();

    photoOneId = res.body.id;
    reusedTagId = res.body.tags.find((tag: { name: string }) => tag.name === 'літо').id;
  });

  // __CHUNK2__

  it('існуючий тег перевикористовується (той самий id)', async () => {
    const res = await uploadPhoto(app.getHttpServer(), owner.cookie, {
      description: 'Друге фото',
      tags: ['літо'],
    }).expect(201);

    photoTwoId = res.body.id;
    const tag = res.body.tags.find((tag: { name: string }) => tag.name === 'літо');
    expect(tag.id).toBe(reusedTagId);
  });

  it('GET /api/photos публічний, від нових до старих, з пагінацією', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/photos?limit=1&page=1')
      .expect(200);

    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].id).toBe(photoTwoId);
    expect(res.body.meta).toEqual(
      expect.objectContaining({ page: 1, limit: 1, total: expect.any(Number) }),
    );
    expect(res.body.meta.totalPages).toBeGreaterThanOrEqual(2);

    const secondPage = await request(app.getHttpServer())
      .get('/api/photos?limit=1&page=2')
      .expect(200);
    expect(secondPage.body.items[0].id).toBe(photoOneId);
  });

  it('GET /api/photos/:id повертає теги та автора', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/photos/${photoOneId}`)
      .expect(200);

    expect(res.body.id).toBe(photoOneId);
    expect(res.body.author).not.toHaveProperty('email');
    expect(res.body.author).not.toHaveProperty('passwordHash');
  });

  it('GET /api/photos/:id неіснуючого — 404', () =>
    request(app.getHttpServer())
      .get('/api/photos/00000000-0000-0000-0000-000000000000')
      .expect(404));

  it('PUT /api/photos/:id: чужий — 403, власник — 200', async () => {
    await request(app.getHttpServer())
      .put(`/api/photos/${photoOneId}`)
      .set('Cookie', stranger.cookie)
      .send({ description: 'зламано' })
      .expect(403);

    const res = await request(app.getHttpServer())
      .put(`/api/photos/${photoOneId}`)
      .set('Cookie', owner.cookie)
      .send({ description: 'оновлений опис' })
      .expect(200);
    expect(res.body.description).toBe('оновлений опис');
  });

  it('PUT: адміністратор може редагувати будь-яку світлину', () =>
    request(app.getHttpServer())
      .put(`/api/photos/${photoTwoId}`)
      .set('Cookie', admin.cookie)
      .send({ description: 'змінено адміном' })
      .expect(200));

  it('PUT /api/photos/:id неіснуючої — 404', () =>
    request(app.getHttpServer())
      .put('/api/photos/00000000-0000-0000-0000-000000000000')
      .set('Cookie', owner.cookie)
      .send({ description: 'x' })
      .expect(404));

  it('DELETE: чужий — 403; адмін видаляє фото і файл із Cloudinary', async () => {
    cloudinary.delete.mockClear();
    await request(app.getHttpServer())
      .delete(`/api/photos/${photoOneId}`)
      .set('Cookie', stranger.cookie)
      .expect(403);

    await request(app.getHttpServer())
      .delete(`/api/photos/${photoTwoId}`)
      .set('Cookie', admin.cookie)
      .expect(200);
    expect(cloudinary.delete).toHaveBeenCalled();
  });

  it('власник видаляє свою світлину, повторний перегляд — 404', async () => {
    await request(app.getHttpServer())
      .delete(`/api/photos/${photoOneId}`)
      .set('Cookie', owner.cookie)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/api/photos/${photoOneId}`)
      .expect(404);
  });

  afterAll(async () => {
    await app.close();
  });
});