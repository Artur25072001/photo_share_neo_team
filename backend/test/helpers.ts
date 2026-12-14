import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AUTH_COOKIE_NAME } from '../src/common/constants.js';

export function makeCredentials(label: string, suffix: string) {
  const safeLabel = label.toLowerCase().replace(/[^a-z0-9]/g, '') || 'user';
  return {
    name: `Е2Е ${label}`,
    username: `${safeLabel}_${suffix}`.slice(0, 20),
    email: `${safeLabel}.${suffix}@e2e.example.com`,
    password: 'Password123',
  };
}

export function suffix(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Успішна реєстрація: повертає id та cookie нового користувача.
 */
export async function registerAndLogin(server: App, credentials: ReturnType<typeof makeCredentials>) {
  const registerRes = await request(server)
    .post('/api/auth/register')
    .send(credentials)
    .expect(201);

  const loginRes = await request(server)
    .post('/api/auth/login')
    .send({ email: credentials.email, password: credentials.password })
    .expect(200);

  const setCookie = loginRes.headers['set-cookie'] as string[];
  const authCookie = setCookie.find((value: string) =>
    value.startsWith(`${AUTH_COOKIE_NAME}=`),
  );
  if (!authCookie) {
    throw new Error('e2e: не вдалося отримати cookie після логіну');
  }
  return { id: registerRes.body.id as string, cookie: authCookie.split(';')[0] };
}

/**
 * Завантаження світлини через API (Cloudinary підмінено фейком).
 * Повертає supertest-обʼєкт: далі чейняться .expect(...) і await.
 */
export function uploadPhoto(
  server: App,
  cookie: string,
  options: { description?: string; tags?: string[] } = {},
) {
  const req = request(server)
    .post('/api/photos')
    .set('Cookie', cookie)
    .field('description', options.description ?? 'Е2Е світлина');

  for (const tag of options.tags ?? []) {
    req.field('tags', tag);
  }

  return req.attach('file', Buffer.from('fake-image-bytes'), {
    filename: 'photo.png',
    contentType: 'image/png',
  });
}

/**
 * Фейк CloudinaryService для e2e: не звертається до мережі.
 */
export function fakeCloudinaryService() {
  return {
    upload: vi.fn(async () => ({
      url: 'https://res.example.com/photo_share/e2e.png',
      publicId: `photo_share/e2e_${suffix()}`,
    })),
    delete: vi.fn(async () => undefined),
    buildUrl: vi.fn(
      (publicId: string, transformation: string) =>
        `https://res.example.com/${transformation}/${publicId}`,
    ),
  };
}