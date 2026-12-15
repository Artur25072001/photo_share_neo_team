import type { Rating } from '../rating.entity.js';

export class RatingResponseDto {
  id: string;
  value: number;
  author: { id: string; username: string; name: string };
  createdAt: Date;

  static from(rating: Rating): RatingResponseDto {
    return {
      id: rating.id,
      value: rating.value,
      author: {
        id: rating.author.id,
        username: rating.author.username,
        name: rating.author.name,
      },
      createdAt: rating.createdAt,
    };
  }
}