import {
  CanActivate,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../../common/decorators/roles.decorator.js';
import type { User, UserRole } from '../../users/user.entity.js';

const ROLE_WEIGHT: Record<UserRole, number> = {
  user: 0,
  moderator: 1,
  admin: 2,
};

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<UserRole[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required || required.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user?: User }>();
    const user = request.user;
    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    const hasSufficientRole = required.some(
      (role) => ROLE_WEIGHT[user.role] >= ROLE_WEIGHT[role],
    );
    if (!hasSufficientRole) {
      throw new ForbiddenException('Insufficient role');
    }
    return true;
  }
}
