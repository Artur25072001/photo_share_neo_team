import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { User } from '../../users/user.entity.js';

/**
 * Користувач, якщо він розпізнаний (OptionalJwtAuthGuard):
 * анонімні запити отримують undefined замість помилки.
 */
export const OptionalCurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): User | undefined =>
    ctx.switchToHttp().getRequest<{ user?: User }>().user,
);