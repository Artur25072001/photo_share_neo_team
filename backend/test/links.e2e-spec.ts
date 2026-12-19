import 'dotenv/config';
import { Test, type TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { CloudinaryService } from '../src/cloudinary/cloudinary.service.js';
import {
  fakeCloudinaryService,
  makeCredentials,
  registerAndLogin,
  suffix,
  uploadPhoto,
} from './helpers.js';


/**
 * Посилання на трансформовані зображення: створення авторизованим,
 * публічний список, QR-код як data URL. Cloudinary підмінено фейком.
 */
describe.skipIf(!process.env.DATABASE_URL)('Links (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  const s = suffix();

  let owner = { id: '', cookie: '' };
  let photoId = '';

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
      makeCredentials('LinkOwner', s),
    );
    const photoRes = await uploadPhoto(app.getHttpServer(), owner.cookie, {
      description: 'Фото для посилань',
    }).expect(201);
    photoId = photoRes.body.id;
  });

  it('POST /api/photos/:id/links без cookie — 401', () =>
    request(app.getHttpServer())
      .post(`/api/photos/${photoId}/links`)
      .send({ transformation: 'thumb' })
      .expect(401));

  it('невідома трансформація — 400', () =>
    request(app.getHttpServer())
      .post(`/api/photos/${photoId}/links`)
      .set('Cookie', owner.cookie)
      .send({ transformation: 'mega' })
      .expect(400));

  it('неіснуюча світлина — 404', () =>
    request(app.getHttpServer())
      .post('/api/photos/00000000-0000-0000-0000-000000000000/links')
      .set('Cookie', owner.cookie)
      .send({ transformation: 'thumb' })
      .expect(404));

  it('POST створює посилання з URL та QR-кодом', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/photos/${photoId}/links`)
      .set('Cookie', owner.cookie)
      .send({ transformation: 'thumb' })
      .expect(201);

    expect(res.body.transformation).toBe('thumb');
    expect(res.body.url).toContain('photo_share');
    expect(res.body.qrCode).toMatch(/^data:image\/png;base64,/);
    expect(res.body.createdAt).toBeTruthy();
  });

  it('GET посилань публічний і повертає збережені від нових до старих', async () => {
    await request(app.getHttpServer())
      .post(`/api/photos/${photoId}/links`)
      .set('Cookie', owner.cookie)
      .send({ transformation: 'card' })
      .expect(201);

    const res = await request(app.getHttpServer())
      .get(`/api/photos/${photoId}/links`)
      .expect(200);

    expect(res.body).toHaveLength(2);
    expect(res.body[0].transformation).toBe('card');
    expect(res.body[1].transformation).toBe('thumb');
    expect(res.body[0]).toHaveProperty('url');
    expect(res.body[0]).toHaveProperty('qrCode');
    expect(res.body[0]).toHaveProperty('createdAt');
  });

  it('GET посилань неіснуючої світлини — 404', () =>
    request(app.getHttpServer())
      .get('/api/photos/00000000-0000-0000-0000-000000000000/links')
      .expect(404));

  afterAll(async () => {
    await app.close();
  });
});