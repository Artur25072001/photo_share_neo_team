import {
  Body,
  Controller,
  Delete,
  Param,
  ParseUUIDPipe,
  Put,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { UserRole } from '../users/user.entity.js';
import type { User } from '../users/user.entity.js';
import { CommentsService } from './comments.service.js';
import { CommentResponseDto } from './dto/comment-response.dto.js';
import { UpdateCommentRequestDto } from './dto/update-comment-request.dto.js';

/** Редагування та видалення коментаря за його id. */
@Controller('comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
    @Body() dto: UpdateCommentRequestDto,
  ): Promise<CommentResponseDto> {
    return this.commentsService.update(id, dto, user);
  }

  /** Видаляти можуть лише модератор та адміністратор (навіть не автор). */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.Moderator)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.commentsService.remove(id);
  }
}