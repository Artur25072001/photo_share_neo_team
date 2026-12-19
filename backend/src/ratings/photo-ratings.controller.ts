import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import type { User } from '../users/user.entity.js';
import { UserRole } from '../users/user.entity.js';
import { CreateRatingRequestDto } from './dto/create-rating-request.dto.js';
import type { RatingResponseDto } from './dto/rating-response.dto.js';
import { RatingsService } from './ratings.service.js';

/** Оцінки однієї світлини: додавання авторизованим, список — лише модерації. */
@Controller('photos/:photoId')
export class PhotoRatingsController {
  constructor(private readonly ratingsService: RatingsService) {}

  /** Нова оцінка: авторизований користувач, не автор світлини, лише один раз. */
  @Post('rating')
  @UseGuards(JwtAuthGuard)
  create(
    @Param('photoId', ParseUUIDPipe) photoId: string,
    @CurrentUser() user: User,
    @Body() dto: CreateRatingRequestDto,
  ): Promise<RatingResponseDto> {
    return this.ratingsService.create(photoId, dto, user);
  }

  /** Усі оцінки світлини з авторами: лише модератор та адміністратор. */
  @Get('rating-list')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.Moderator)
  list(
    @Param('photoId', ParseUUIDPipe) photoId: string,
  ): Promise<RatingResponseDto[]> {
    return this.ratingsService.listByPhoto(photoId);
  }
}