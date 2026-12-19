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
 * Пошук і фільтри стрічки: search за описом/тегами, точний tag,
 * сортування за датою та рейтингом, author лише для модерації.
 */
describe.skipIf(!process.env.DATABASE_URL)('Search (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  const s = suffix();

  let ownerOne = { id: '', cookie: '' };
  let ownerTwo = { id: '', cookie: '' };
  let rater = { id: '', cookie: '' };
  let moderator = { id: '', cookie: '' };
  let photoOneId = '';
  let photoTwoId = '';
  const uniqueWord = `searchirable${s}`;
  const catTag = `cat_${s}`;
  const dogTag = `dog_${s}`;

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

    ownerOne = await registerAndLogin(
      app.getHttpServer(),
      makeCredentials('SrAuthor1', s),
    );
    ownerTwo = await registerAndLogin(
      app.getHttpServer(),
      makeCredentials('SrAuthor2', s),
    );
    rater = await registerAndLogin(
      app.getHttpServer(),
      makeCredentials('SrRater', s),
    );
    moderator = await registerAndLogin(
      app.getHttpServer(),
      makeCredentials('SrModer', s),
    );
    const usersRepo = dataSource.getRepository(User);
    await usersRepo.update({ id: ownerOne.id }, { role: UserRole.User });
    await usersRepo.update({ id: ownerTwo.id }, { role: UserRole.User });
    await usersRepo.update({ id: rater.id }, { role: UserRole.User });
    await usersRepo.update({ id: moderator.id }, { role: UserRole.Moderator });

    const photoOneRes = await uploadPhoto(app.getHttpServer(), ownerOne.cookie, {
      description: `${uniqueWord} та 100%_literal на терасі`,
      tags: [catTag],
    }).expect(201);
    photoOneId = photoOneRes.body.id;

    const photoTwoRes = await uploadPhoto(app.getHttpServer(), ownerTwo.cookie, {
      description: 'Прогулянка парком',
      tags: [dogTag],
    }).expect(201);
    photoTwoId = photoTwoRes.body.id;

    // 5 зірок першій, 1 — другій: детермінований порядок sort=rating
    await request(app.getHttpServer())
      .post(`/api/photos/${photoOneId}/rating`)
      .set('Cookie', rater.cookie)
      .send({ value: 5 })
      .expect(201);
    await request(app.getHttpServer())
      .post(`/api/photos/${photoTwoId}/rating`)
      .set('Cookie', rater.cookie)
      .send({ value: 1 })
      .expect(201);
  });

  it('search знаходить за словом з опису', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/photos?search=${uniqueWord}`)
      .expect(200);
    expect(res.body.items.map((item: { id: string }) => item.id)).toEqual([
      photoOneId,
    ]);
  });

  it('search знаходить і за назвою тегу', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/photos?search=${dogTag}`)
      .expect(200);
    expect(res.body.items.map((item: { id: string }) => item.id)).toEqual([
      photoTwoId,
    ]);
  });

  it('символи % і _ у пошуку не працюють як маски', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/photos?search=100%25_literal')
      .expect(200);
    const ids = res.body.items.map((item: { id: string }) => item.id);
    expect(ids).toContain(photoOneId);
  });

  it('tag фільтрує за точною назвою, пагінація сумісна з фільтром', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/photos?tag=${catTag}&page=1&limit=1`)
      .expect(200);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].id).toBe(photoOneId);
    expect(res.body.meta).toEqual(
      expect.objectContaining({ page: 1, limit: 1, total: 1, totalPages: 1 }),
    );
  });

  it('sort=rating&order=desc ставить вищий рейтинг першим', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/photos?sort=rating&order=desc&limit=100')
      .expect(200);
    const ids = res.body.items.map((item: { id: string }) => item.id);
    expect(ids.indexOf(photoOneId)).toBeGreaterThan(-1);
    expect(ids.indexOf(photoOneId)).toBeLessThan(ids.indexOf(photoTwoId));
  });

  it('sort=date&order=asc ставить старішу світлину раніше', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/photos?sort=date&order=asc&limit=100')
      .expect(200);
    const ids = res.body.items.map((item: { id: string }) => item.id);
    expect(ids.indexOf(photoOneId)).toBeGreaterThan(-1);
    expect(ids.indexOf(photoOneId)).toBeLessThan(ids.indexOf(photoTwoId));
  });

  it('author: анонім і звичайний користувач — 403', async () => {
    const authorTwoUsername = makeCredentials('SrAuthor2', s).username;
    await request(app.getHttpServer())
      .get(`/api/photos?author=${authorTwoUsername}`)
      .expect(403);

    await request(app.getHttpServer())
      .get(`/api/photos?author=${authorTwoUsername}`)
      .set('Cookie', rater.cookie)
      .expect(403);
  });

  it('author: модератор бачить світлини лише обраного автора', async () => {
    const authorTwoUsername = makeCredentials('SrAuthor2', s).username;
    const res = await request(app.getHttpServer())
      .get(`/api/photos?author=${authorTwoUsername}&limit=100`)
      .set('Cookie', moderator.cookie)
      .expect(200);

    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].id).toBe(photoTwoId);
    expect(res.body.items[0].author.username).toBe(authorTwoUsername);
  });

  it('author: невідомий username — 404', () =>
    request(app.getHttpServer())
      .get(`/api/photos?author=nb_${s}`)
      .set('Cookie', moderator.cookie)
      .expect(404));

  it('невідомий sort — 400', () =>
    request(app.getHttpServer())
      .get('/api/photos?sort=popularity')
      .expect(400));

  afterAll(async () => {
    await app.close();
  });
});