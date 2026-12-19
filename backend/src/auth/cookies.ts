import type { CookieOptions, Response } from 'express';
import {
  AUTH_COOKIE_MAX_AGE_MS,
  AUTH_COOKIE_NAME,
} from '../common/constants.js';

export { AUTH_COOKIE_NAME };

export function accessTokenCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: AUTH_COOKIE_MAX_AGE_MS,
    path: '/',
  };
}

/** Видаляє cookie із токеном: ті самі атрибути, щоб браузер збіг за імʼям і шляхом. */
export function clearAuthCookie(res: Response): void {
  const { httpOnly, sameSite, secure, path } = accessTokenCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, { httpOnly, sameSite, secure, path });
}
