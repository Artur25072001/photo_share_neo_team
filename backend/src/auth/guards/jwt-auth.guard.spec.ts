import type { ExecutionContext } from '@nestjs/common';
import { UnauthorizedException } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { OptionalJwtAuthGuard } from './optional-jwt-auth.guard.js';
import { AUTH_COOKIE_NAME } from '../../common/constants.js';
import { makeUser } from '../../common/testing/make-user.js';
import type { DataSource } from 'typeorm';
import { User } from '../../users/user.entity.js';

function makeContext(request: Record<string, unknown>) {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => undefined,
    getClass: () => undefined,
  } as unknown as ExecutionContext;
}

function makeGuard(
  verifyAsync: ReturnType<typeof vi.fn>,
  userFindOneBy: ReturnType<typeof vi.fn>,
  revokedFindOneBy: ReturnType<typeof vi.fn>,
) {
  const jwtService = { verifyAsync } as unknown as JwtService;
  const getRepository = vi.fn((entity: unknown) =>
    entity === User
      ? { findOneBy: userFindOneBy }
      : { findOneBy: revokedFindOneBy },
  );
  const dataSource = { getRepository } as unknown as DataSource;
  return new JwtAuthGuard(jwtService, dataSource);
}

describe('JwtAuthGuard', () => {
  const activeUser = makeUser();

  it('без cookie — 401', async () => {
    const verifyAsync = vi.fn();
    const guard = makeGuard(verifyAsync, vi.fn(), vi.fn());

    await expect(
      guard.canActivate(makeContext({ cookies: {} })),
    ).rejects.toThrow(UnauthorizedException);
    expect(verifyAsync).not.toHaveBeenCalled();
  });

  it('токен не читається (пошкоджений/протермінований) — 401', async () => {
    const verifyAsync = vi.fn().mockRejectedValue(new Error('jwt expired'));
    const guard = makeGuard(verifyAsync, vi.fn(), vi.fn());

    await expect(
      guard.canActivate(
        makeContext({ cookies: { [AUTH_COOKIE_NAME]: 'bad.token' } }),
      ),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('токен із чорного списку (після logout) — 401, користувач не шукається', async () => {
    const verifyAsync = vi
      .fn()
      .mockResolvedValue({ sub: activeUser.id, jti: 'jti-1' });
    const userFindOneBy = vi.fn();
    const revokedFindOneBy = vi
      .fn()
      .mockResolvedValue({ jti: 'jti-1', expiresAt: new Date() });
    const guard = makeGuard(verifyAsync, userFindOneBy, revokedFindOneBy);

    await expect(
      guard.canActivate(
        makeContext({ cookies: { [AUTH_COOKIE_NAME]: 'token' } }),
      ),
    ).rejects.toThrow(UnauthorizedException);
    expect(revokedFindOneBy).toHaveBeenCalledWith({ jti: 'jti-1' });
    expect(userFindOneBy).not.toHaveBeenCalled();
  });

  it('валідний jti поза чорним списком — прохід, user у request', async () => {
    const verifyAsync = vi
      .fn()
      .mockResolvedValue({ sub: activeUser.id, jti: 'jti-2' });
    const revokedFindOneBy = vi.fn().mockResolvedValue(null);
    const guard = makeGuard(
      verifyAsync,
      vi.fn().mockResolvedValue(activeUser),
      revokedFindOneBy,
    );
    const request: Record<string, unknown> = {
      cookies: { [AUTH_COOKIE_NAME]: 'token' },
    };

    await expect(guard.canActivate(makeContext(request))).resolves.toBe(true);
    expect(revokedFindOneBy).toHaveBeenCalledWith({ jti: 'jti-2' });
    expect(request.user).toBe(activeUser);
  });

  it('легасі-токен без jti не перевіряється за чорним списком', async () => {
    const verifyAsync = vi.fn().mockResolvedValue({ sub: activeUser.id });
    const revokedFindOneBy = vi.fn();
    const guard = makeGuard(
      verifyAsync,
      vi.fn().mockResolvedValue(activeUser),
      revokedFindOneBy,
    );

    await expect(
      guard.canActivate(
        makeContext({ cookies: { [AUTH_COOKIE_NAME]: 'token' } }),
      ),
    ).resolves.toBe(true);
    expect(revokedFindOneBy).not.toHaveBeenCalled();
  });

  it('користувача видалено з бази — 401', async () => {
    const verifyAsync = vi.fn().mockResolvedValue({ sub: activeUser.id });
    const findOneBy = vi.fn().mockResolvedValue(null);
    const guard = makeGuard(verifyAsync, findOneBy, vi.fn());

    await expect(
      guard.canActivate(
        makeContext({ cookies: { [AUTH_COOKIE_NAME]: 'token' } }),
      ),
    ).rejects.toThrow(UnauthorizedException);
    expect(findOneBy).toHaveBeenCalledWith({ id: activeUser.id });
  });

  it('неактивний користувач із раніше виданим токеном — 401', async () => {
    const verifyAsync = vi.fn().mockResolvedValue({ sub: activeUser.id });
    const findOneBy = vi.fn().mockResolvedValue(makeUser({ isActive: false }));
    const guard = makeGuard(verifyAsync, findOneBy, vi.fn());

    await expect(
      guard.canActivate(
        makeContext({ cookies: { [AUTH_COOKIE_NAME]: 'token' } }),
      ),
    ).rejects.toThrow(UnauthorizedException);
  });
});

describe('OptionalJwtAuthGuard', () => {
  const activeUser = makeUser();

  function makeOptionalGuard(
    verifyAsync: ReturnType<typeof vi.fn>,
    userFindOneBy: ReturnType<typeof vi.fn>,
    revokedFindOneBy: ReturnType<typeof vi.fn>,
  ) {
    const getRepository = vi.fn((entity: unknown) =>
      entity === User
        ? { findOneBy: userFindOneBy }
        : { findOneBy: revokedFindOneBy },
    );
    return new OptionalJwtAuthGuard(
      { verifyAsync } as unknown as JwtService,
      { getRepository } as unknown as DataSource,
    );
  }

  it('без cookie — анонімний запит проходить', async () => {
    const verifyAsync = vi.fn();
    const guard = makeOptionalGuard(verifyAsync, vi.fn(), vi.fn());

    await expect(
      guard.canActivate(makeContext({ cookies: {} })),
    ).resolves.toBe(true);
    expect(verifyAsync).not.toHaveBeenCalled();
  });

  it('невалідний токен — запит проходить анонімно', async () => {
    const verifyAsync = vi.fn().mockRejectedValue(new Error('broken'));
    const guard = makeOptionalGuard(verifyAsync, vi.fn(), vi.fn());

    await expect(
      guard.canActivate(
        makeContext({ cookies: { [AUTH_COOKIE_NAME]: 'bad.token' } }),
      ),
    ).resolves.toBe(true);
  });

  it('валідний токен — user у request', async () => {
    const verifyAsync = vi
      .fn()
      .mockResolvedValue({ sub: activeUser.id, jti: 'jti-3' });
    const guard = makeOptionalGuard(
      verifyAsync,
      vi.fn().mockResolvedValue(activeUser),
      vi.fn().mockResolvedValue(null),
    );
    const request: Record<string, unknown> = {
      cookies: { [AUTH_COOKIE_NAME]: 'token' },
    };

    await expect(guard.canActivate(makeContext(request))).resolves.toBe(true);
    expect(request.user).toBe(activeUser);
  });
});
