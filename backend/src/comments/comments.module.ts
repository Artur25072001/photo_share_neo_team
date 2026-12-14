import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Photo } from '../photos/photo.entity.js';
import { Comment } from './comment.entity.js';
import { CommentsController } from './comments.controller.js';
import { CommentsService } from './comments.service.js';
import { PhotoCommentsController } from './photo-comments.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([Comment, Photo])],
  controllers: [PhotoCommentsController, CommentsController],
  providers: [CommentsService],
})
export class CommentsModule {}
