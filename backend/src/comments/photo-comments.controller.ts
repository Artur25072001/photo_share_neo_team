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
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { User } from '../users/user.entity.js';
import { CommentsService } from './comments.service.js';
import { CommentResponseDto } from './dto/comment-response.dto.js';
import { CreateCommentRequestDto } from './dto/create-comment-request.dto.js';

/** Коментарі однієї світлини: додавання (авторизовані) та список (публічний). */
@Controller('photos/:photoId/comments')
export class PhotoCommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  create(
    @Param('photoId', ParseUUIDPipe) photoId: string,
    @CurrentUser() user: User,
    @Body() dto: CreateCommentRequestDto,
  ): Promise<CommentResponseDto> {
    return this.commentsService.create(photoId, dto, user);
  }

  @Get()
  list(
    @Param('photoId', ParseUUIDPipe) photoId: string,
  ): Promise<CommentResponseDto[]> {
    return this.commentsService.listByPhoto(photoId);
  }
}