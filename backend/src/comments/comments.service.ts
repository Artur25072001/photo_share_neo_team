import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Photo } from '../photos/photo.entity.js';
import type { User } from '../users/user.entity.js';
import { Comment } from './comment.entity.js';
import { CommentResponseDto } from './dto/comment-response.dto.js';
import { CreateCommentRequestDto } from './dto/create-comment-request.dto.js';
import { UpdateCommentRequestDto } from './dto/update-comment-request.dto.js';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment)
    private readonly commentsRepository: Repository<Comment>,
    @InjectRepository(Photo)
    private readonly photosRepository: Repository<Photo>,
  ) {}

  async create(
    photoId: string,
    dto: CreateCommentRequestDto,
    author: User,
  ): Promise<CommentResponseDto> {
    const photo = await this.findPhotoOrThrow(photoId);
    const comment = await this.commentsRepository.save(
      this.commentsRepository.create({ text: dto.text, photo, author }),
    );
    return CommentResponseDto.from(comment);
  }

  async listByPhoto(photoId: string): Promise<CommentResponseDto[]> {
    const photo = await this.findPhotoOrThrow(photoId);
    const comments = await this.commentsRepository.find({
      where: { photo: { id: photo.id } },
      relations: { author: true, photo: true },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    return comments.map((comment) => CommentResponseDto.from(comment));
  }

  /** Редагувати коментар може лише його автор (updated_at змінюється). */
  async update(
    id: string,
    dto: UpdateCommentRequestDto,
    actor: User,
  ): Promise<CommentResponseDto> {
    const comment = await this.commentsRepository.findOne({
      where: { id },
      relations: { author: true, photo: true },
    });
    if (!comment) {
      throw new NotFoundException('Comment not found');
    }
    if (comment.author.id !== actor.id) {
      throw new ForbiddenException('Only the author can edit this comment');
    }

    comment.text = dto.text;
    const saved = await this.commentsRepository.save(comment);
    return CommentResponseDto.from(saved);
  }

  /**
   * Видаляти коментарі можуть лише модератор та адміністратор.
   * Роль перевіряє RolesGuard на маршруті; тут лише сама операція.
   */
  async remove(id: string): Promise<void> {
    const comment = await this.commentsRepository.findOneBy({ id });
    if (!comment) {
      throw new NotFoundException('Comment not found');
    }
    await this.commentsRepository.delete(comment.id);
  }

  private async findPhotoOrThrow(photoId: string): Promise<Photo> {
    const photo = await this.photosRepository.findOneBy({ id: photoId });
    if (!photo) {
      throw new NotFoundException('Photo not found');
    }
    return photo;
  }
}