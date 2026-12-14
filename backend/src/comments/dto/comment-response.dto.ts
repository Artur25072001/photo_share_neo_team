import { Comment } from '../comment.entity.js';

export class CommentResponseDto {
  id: string;
  text: string;
  photoId: string;
  author: { id: string; username: string; name: string };
  createdAt: Date;
  updatedAt: Date;

  static from(comment: Comment): CommentResponseDto {
    return {
      id: comment.id,
      text: comment.text,
      photoId: comment.photo.id,
      author: {
        id: comment.author.id,
        username: comment.author.username,
        name: comment.author.name,
      },
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
    };
  }
}