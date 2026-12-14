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
 * Коментарі: додавання авторизованим, список, редагування автором
 * і видалення лише модератором/адміністратором.
 */
describe.skipIf(!process.env.DATABASE_URL)('Comments (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  const s = suffix();

  let author = { id: '', cookie: '' };
  let attacker = { id: '', cookie: '' };
  let moderator = { id: '', cookie: '' };
  let admin = { id: '', cookie: '' };
  let photoId = '';
  let commentOne = '';
  let commentTwo = '';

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

    author = await registerAndLogin(
      app.getHttpServer(),
      makeCredentials('ComAuthor', s),
    );
    attacker = await registerAndLogin(
      app.getHttpServer(),
      makeCredentials('ComChuzh', s),
    );
    moderator = await registerAndLogin(
      app.getHttpServer(),
      makeCredentials('ComModer', s),
    );
    admin = await registerAndLogin(
      app.getHttpServer(),
      makeCredentials('ComAdmin', s),
    );
    const usersRepo = dataSource.getRepository(User);
    await usersRepo.update({ id: author.id }, { role: UserRole.User });
    await usersRepo.update({ id: attacker.id }, { role: UserRole.User });
    await usersRepo.update({ id: moderator.id }, { role: UserRole.Moderator });
    await usersRepo.update({ id: admin.id }, { role: UserRole.Admin });

    const photoRes = await uploadPhoto(app.getHttpServer(), author.cookie, {
      description: 'Фото з коментарями',
    }).expect(201);
    photoId = photoRes.body.id;
  });

  it('POST коментаря без cookie — 401', () =>
    request(app.getHttpServer())
      .post(`/api/photos/${photoId}/comments`)
      .send({ text: 'анонім' })
      .expect(401));

  it('POST коментаря авторизованим — 201 з автором', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/photos/${photoId}/comments`)
      .set('Cookie', author.cookie)
      .send({ text: 'Перший коментар' })
      .expect(201);

    expect(res.body.text).toBe('Перший коментар');
    expect(res.body.photoId).toBe(photoId);
    expect(res.body.author.id).toBe(author.id);
    commentOne = res.body.id;
  });

  it('порожній текст — 400', () =>
    request(app.getHttpServer())
      .post(`/api/photos/${photoId}/comments`)
      .set('Cookie', author.cookie)
      .send({ text: '   ' })
      .expect(400));

  it('коментар до неіснуючої світлини — 404', () =>
    request(app.getHttpServer())
      .post('/api/photos/00000000-0000-0000-0000-000000000000/comments')
      .set('Cookie', author.cookie)
      .send({ text: 'коментар' })
      .expect(404));

  it('GET коментарів публічний, від старих до нових', async () => {
    const second = await request(app.getHttpServer())
      .post(`/api/photos/${photoId}/comments`)
      .set('Cookie', author.cookie)
      .send({ text: 'Другий коментар' })
      .expect(201);
    commentTwo = second.body.id;

    const res = await request(app.getHttpServer())
      .get(`/api/photos/${photoId}/comments`)
      .expect(200);

    expect(res.body).toHaveLength(2);
    expect(res.body[0].id).toBe(commentOne);
    expect(res.body[1].id).toBe(commentTwo);
  });

  it('PUT: автор змінює текст, updated_at не старішає', async () => {
    const res = await request(app.getHttpServer())
      .put(`/api/comments/${commentOne}`)
      .set('Cookie', author.cookie)
      .send({ text: 'Виправлений текст' })
      .expect(200);

    expect(res.body.text).toBe('Виправлений текст');
    const updated = new Date(res.body.updatedAt).getTime();
    const created = new Date(res.body.createdAt).getTime();
    expect(updated).toBeGreaterThanOrEqual(created);
  });

  it('PUT чужого коментаря — 403', () =>
    request(app.getHttpServer())
      .put(`/api/comments/${commentOne}`)
      .set('Cookie', attacker.cookie)
      .send({ text: 'зламано' })
      .expect(403));

  it('PUT неіснуючого коментаря — 404', () =>
    request(app.getHttpServer())
      .put('/api/comments/00000000-0000-0000-0000-000000000000')
      .set('Cookie', author.cookie)
      .send({ text: 'x' })
      .expect(404));

  it('DELETE: сам автор не може видалити (403)', () =>
    request(app.getHttpServer())
      .delete(`/api/comments/${commentOne}`)
      .set('Cookie', author.cookie)
      .expect(403));

  it('DELETE звичайним користувачем — 403', () =>
    request(app.getHttpServer())
      .delete(`/api/comments/${commentOne}`)
      .set('Cookie', attacker.cookie)
      .expect(403));

  it('DELETE модератором — 200', () =>
    request(app.getHttpServer())
      .delete(`/api/comments/${commentOne}`)
      .set('Cookie', moderator.cookie)
      .expect(200));

  it('DELETE адміністратором — 200', () =>
    request(app.getHttpServer())
      .delete(`/api/comments/${commentTwo}`)
      .set('Cookie', admin.cookie)
      .expect(200));

  it('коментарів більше немає', () =>
    request(app.getHttpServer())
      .get(`/api/photos/${photoId}/comments`)
      .expect(200)
      .expect([]));

  afterAll(async () => {
    await app.close();
  });
});