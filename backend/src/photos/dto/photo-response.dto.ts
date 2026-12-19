import type { Photo } from '../photo.entity.js';

export interface PhotoUrlsDto {
  thumb: string;
  card: string;
  full: string;
}

export class PhotoResponseDto {
  id: string;
  imageUrl: string;
  publicId: string;
  description: string | null;
  urls: PhotoUrlsDto;
  tags: { id: string; name: string }[];
  author: { id: string; username: string; name: string };
  rating: number;
  ratingCount: number;
  createdAt: Date;
  updatedAt: Date;

  static from(photo: Photo, urls: PhotoUrlsDto): PhotoResponseDto {
    return {
      id: photo.id,
      imageUrl: photo.imageUrl,
      publicId: photo.publicId,
      description: photo.description,
      urls,
      tags: (photo.tags ?? []).map((tag) => ({ id: tag.id, name: tag.name })),
      author: {
        id: photo.owner.id,
        username: photo.owner.username,
        name: photo.owner.name,
      },
      rating: photo.ratingAvg ?? 0,
      ratingCount: photo.ratingCount ?? 0,
      createdAt: photo.createdAt,
      updatedAt: photo.updatedAt,
    };
  }
}