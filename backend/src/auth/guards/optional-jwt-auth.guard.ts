import {
  Injectable,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard.js';

/**
 * Авторизація для публічних маршрутів: валідний токен додає request.user
 * (наприклад, для фільтру за автором), а невалідний або відсутній
 * не ламає запит — він просто лишається анонімним.
 */
@Injectable()
export class OptionalJwtAuthGuard extends JwtAuthGuard {
  override async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      return await super.canActivate(context);
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        return true;
      }
      throw error;
    }
  }
}