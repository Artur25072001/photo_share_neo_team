import {
  Controller,
  Delete,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UserRole } from '../users/user.entity.js';
import { RatingsService } from './ratings.service.js';

/** Видалення оцінки за її id — лише модератор та адміністратор. */
@Controller('ratings')
export class RatingsController {
  constructor(private readonly ratingsService: RatingsService) {}

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.Moderator)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.ratingsService.remove(id);
  }
}