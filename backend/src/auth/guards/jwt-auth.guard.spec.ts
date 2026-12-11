import type { ExecutionContext } from '@nestjs/common';
import { UnauthorizedException } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { AUTH_COOKIE_NAME } from '../../common/constants.js';
import { makeUser } from '../../common/testing/make-user.js';
import type { DataSource } from 'typeorm';

function makeContext(request: Record<string, unknown>) {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => undefined,
    getClass: () => undefined,
  } as unknown as ExecutionContext;
}

function makeGuard(
  verifyAsync: ReturnType<typeof vi.fn>,
  findOneBy: ReturnType<typeof vi.fn>,
) {
  const jwtService = { verifyAsync } as unknown as JwtService;
  const dataSource = {
    getRepository: () => ({ findOneBy }),
  } as unknown as DataSource;
  return new JwtAuthGuard(jwtService, dataSource);
}

describe('JwtAuthGuard', () => {
  const activeUser = makeUser();

  it('без cookie — 401', async () => {
    const verifyAsync = vi.fn();
    const guard = makeGuard(verifyAsync, vi.fn());

    await expect(
      guard.canActivate(makeContext({ cookies: {} })),
    ).rejects.toThrow(UnauthorizedException);
    expect(verifyAsync).not.toHaveBeenCalled();
  });

  it('токен не читається (пошкоджений/протермінований) — 401', async () => {
    const verifyAsync = vi.fn().mockRejectedValue(new Error('jwt expired'));
    const guard = makeGuard(verifyAsync, vi.fn());

    await expect(
      guard.canActivate(
        makeContext({ cookies: { [AUTH_COOKIE_NAME]: 'bad.token' } }),
      ),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('користувача видалено з бази — 401', async () => {
    const verifyAsync = vi.fn().mockResolvedValue({ sub: activeUser.id });
    const findOneBy = vi.fn().mockResolvedValue(null);
    const guard = makeGuard(verifyAsync, findOneBy);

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
    const guard = makeGuard(verifyAsync, findOneBy);

    await expect(
      guard.canActivate(
        makeContext({ cookies: { [AUTH_COOKIE_NAME]: 'token' } }),
      ),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('валідний токен активного користувача — прохід, user у request', async () => {
    const verifyAsync = vi.fn().mockResolvedValue({ sub: activeUser.id });
    const findOneBy = vi.fn().mockResolvedValue(activeUser);
    const guard = makeGuard(verifyAsync, findOneBy);
    const request: Record<string, unknown> = {
      cookies: { [AUTH_COOKIE_NAME]: 'token' },
    };

    await expect(guard.canActivate(makeContext(request))).resolves.toBe(true);
    expect(request.user).toBe(activeUser);
  });
});
