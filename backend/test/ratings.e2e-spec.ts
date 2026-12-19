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
 * Оцінки світлин: 1–5 зірок, один раз, не свою; список і видалення
 * лише модератором/адміністратором; агрегати фото перераховуються.
 */
describe.skipIf(!process.env.DATABASE_URL)('Ratings (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  const s = suffix();

  let owner = { id: '', cookie: '' };
  let rater = { id: '', cookie: '' };
  let secondRater = { id: '', cookie: '' };
  let moderator = { id: '', cookie: '' };
  let photoId = '';
  let raterRatingId = '';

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

    owner = await registerAndLogin(
      app.getHttpServer(),
      makeCredentials('RateOwner', s),
    );
    rater = await registerAndLogin(
      app.getHttpServer(),
      makeCredentials('RateFirst', s),
    );
    secondRater = await registerAndLogin(
      app.getHttpServer(),
      makeCredentials('RateSecnd', s),
    );
    moderator = await registerAndLogin(
      app.getHttpServer(),
      makeCredentials('RateModer', s),
    );
    const usersRepo = dataSource.getRepository(User);
    await usersRepo.update({ id: owner.id }, { role: UserRole.User });
    await usersRepo.update({ id: rater.id }, { role: UserRole.User });
    await usersRepo.update({ id: secondRater.id }, { role: UserRole.User });
    await usersRepo.update({ id: moderator.id }, { role: UserRole.Moderator });

    const photoRes = await uploadPhoto(app.getHttpServer(), owner.cookie, {
      description: 'Фото для оцінок',
    }).expect(201);
    photoId = photoRes.body.id;
  });

  it('POST /api/photos/:id/rating без cookie — 401', () =>
    request(app.getHttpServer())
      .post(`/api/photos/${photoId}/rating`)
      .send({ value: 5 })
      .expect(401));

  it('значення поза межами 1–5 — 400', async () => {
    for (const value of [0, 6, 3.5, '5', null]) {
      const res = await request(app.getHttpServer())
        .post(`/api/photos/${photoId}/rating`)
        .set('Cookie', rater.cookie)
        .send({ value });
      expect(res.status).toBe(400);
    }
  });

  it('неіснуюча світлина — 404', () =>
    request(app.getHttpServer())
      .post('/api/photos/00000000-0000-0000-0000-000000000000/rating')
      .set('Cookie', rater.cookie)
      .send({ value: 5 })
      .expect(404));

  it('власну світлину оцінити не можна — 403', () =>
    request(app.getHttpServer())
      .post(`/api/photos/${photoId}/rating`)
      .set('Cookie', owner.cookie)
      .send({ value: 5 })
      .expect(403));

  it('оцінка 5 приймається, агрегати фото оновлюються', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/photos/${photoId}/rating`)
      .set('Cookie', rater.cookie)
      .send({ value: 5 })
      .expect(201);

    expect(res.body.value).toBe(5);
    expect(res.body.author.id).toBe(rater.id);
    raterRatingId = res.body.id;

    const photoRes = await request(app.getHttpServer())
      .get(`/api/photos/${photoId}`)
      .expect(200);
    expect(photoRes.body.rating).toBe(5);
    expect(photoRes.body.ratingCount).toBe(1);
  });

  it('повторна оцінка того самого користувача — 409', () =>
    request(app.getHttpServer())
      .post(`/api/photos/${photoId}/rating`)
      .set('Cookie', rater.cookie)
      .send({ value: 4 })
      .expect(409));


  it('rating-list: анонім — 401, звичайний користувач — 403', async () => {
    await request(app.getHttpServer())
      .get(`/api/photos/${photoId}/rating-list`)
      .expect(401);

    await request(app.getHttpServer())
      .get(`/api/photos/${photoId}/rating-list`)
      .set('Cookie', rater.cookie)
      .expect(403);
  });

  it('rating-list модератором — список оцінок з авторами', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/photos/${photoId}/rating-list`)
      .set('Cookie', moderator.cookie)
      .expect(200);

    expect(res.body).toHaveLength(1);
    expect(res.body[0].value).toBe(5);
    expect(res.body[0].author).toEqual(
      expect.objectContaining({ id: rater.id }),
    );
  });

  it('друга оцінка — середній рейтинг 4.5 з двох оцінок', async () => {
    await request(app.getHttpServer())
      .post(`/api/photos/${photoId}/rating`)
      .set('Cookie', secondRater.cookie)
      .send({ value: 4 })
      .expect(201);

    const photoRes = await request(app.getHttpServer())
      .get(`/api/photos/${photoId}`)
      .expect(200);
    expect(photoRes.body.rating).toBe(4.5);
    expect(photoRes.body.ratingCount).toBe(2);
  });

  it('DELETE /api/ratings/:id звичайним користувачем — 403', () =>
    request(app.getHttpServer())
      .delete(`/api/ratings/${raterRatingId}`)
      .set('Cookie', rater.cookie)
      .expect(403));

  it('DELETE модератором перераховує агрегати фото', async () => {
    await request(app.getHttpServer())
      .delete(`/api/ratings/${raterRatingId}`)
      .set('Cookie', moderator.cookie)
      .expect(200);

    const photoRes = await request(app.getHttpServer())
      .get(`/api/photos/${photoId}`)
      .expect(200);
    expect(photoRes.body.rating).toBe(4);
    expect(photoRes.body.ratingCount).toBe(1);

    const listRes = await request(app.getHttpServer())
      .get(`/api/photos/${photoId}/rating-list`)
      .set('Cookie', moderator.cookie)
      .expect(200);
    expect(listRes.body).toHaveLength(1);
    expect(listRes.body[0].value).toBe(4);
  });

  it('DELETE неіснуючої оцінки — 404', () =>
    request(app.getHttpServer())
      .delete('/api/ratings/00000000-0000-0000-0000-000000000000')
      .set('Cookie', moderator.cookie)
      .expect(404));

  afterAll(async () => {
    await app.close();
  });
});
