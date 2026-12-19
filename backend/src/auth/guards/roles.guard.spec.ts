import type { ExecutionContext } from '@nestjs/common';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard.js';
import { makeUser } from '../../common/testing/make-user.js';
import { UserRole } from '../../users/user.entity.js';

function makeContext(user: unknown) {
  return {
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
    getHandler: () => undefined,
    getClass: () => undefined,
  } as unknown as ExecutionContext;
}

function makeGuard(metadata: UserRole[] | undefined) {
  const reflector = {
    getAllAndOverride: vi.fn().mockReturnValue(metadata),
  } as unknown as Reflector;
  return new RolesGuard(reflector);
}

describe('RolesGuard', () => {
  it('без метаданих(@Roles) — прохід', () => {
    const guard = makeGuard(undefined);
    expect(guard.canActivate(makeContext(undefined))).toBe(true);
  });

  it('без користувача (метадані є) — 401', () => {
    const guard = makeGuard([UserRole.Admin]);
    expect(() => guard.canActivate(makeContext(undefined))).toThrow(
      UnauthorizedException,
    );
  });

  it('недостатня роль — 403', () => {
    const guard = makeGuard([UserRole.Admin]);
    const user = makeUser({ role: UserRole.User });
    expect(() => guard.canActivate(makeContext(user))).toThrow(
      ForbiddenException,
    );
  });

  it('модератор проходить маршрут для user (ієрархія ролей)', () => {
    const guard = makeGuard([UserRole.User]);
    const user = makeUser({ role: UserRole.Moderator });
    expect(guard.canActivate(makeContext(user))).toBe(true);
  });

  it('адміністратор проходить маршрут для moderator/admin', () => {
    const guard = makeGuard([UserRole.Moderator, UserRole.Admin]);
    const user = makeUser({ role: UserRole.Admin });
    expect(guard.canActivate(makeContext(user))).toBe(true);
  });
});
