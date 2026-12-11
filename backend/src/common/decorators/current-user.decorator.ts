import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { User } from '../../users/user.entity.js';

/**
 * Доступ до поточного користувача в обробнику маршруту.
 * Користувача додає JwtAuthGuard (завжди свіжі дані з бази).
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): User => {
    const request = ctx.switchToHttp().getRequest<{ user?: User }>();
    if (!request.user) {
      throw new Error('CurrentUser використано без JwtAuthGuard');
    }
    return request.user;
  },
);
