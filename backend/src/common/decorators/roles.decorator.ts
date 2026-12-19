import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '../../users/user.entity.js';

export const ROLES_KEY = 'roles';

/** Позначає мінімальні ролі для маршруту: @Roles(UserRole.Moderator, UserRole.Admin). */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
