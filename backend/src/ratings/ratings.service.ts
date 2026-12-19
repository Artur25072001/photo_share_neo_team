import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import {
  DataSource,
  type EntityManager,
  QueryFailedError,
  Repository,
} from 'typeorm';
import { Photo } from '../photos/photo.entity.js';
import type { User } from '../users/user.entity.js';
import { Rating } from './rating.entity.js';
import { RatingResponseDto } from './dto/rating-response.dto.js';
import type { CreateRatingRequestDto } from './dto/create-rating-request.dto.js';

const PG_UNIQUE_VIOLATION = '23505';

const RATING_RELATIONS = { author: true } as const;

@Injectable()
export class RatingsService {
  constructor(
    @InjectRepository(Rating)
    private readonly ratingsRepository: Repository<Rating>,
    @InjectRepository(Photo)
    private readonly photosRepository: Repository<Photo>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  /**
   * Нова оцінка світлини. Неіснуюча світлина — 404, власна — 403,
   * повторна — 409. Оцінка й агрегати фото (середній рейтинг, кількість)
   * зберігаються в одній транзакції.
   */
  async create(
    photoId: string,
    dto: CreateRatingRequestDto,
    actor: User,
  ): Promise<RatingResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const photo = await manager.findOne(Photo, {
        where: { id: photoId },
        relations: { owner: true },
      });
      if (!photo) {
        throw new NotFoundException('Photo not found');
      }
      if (photo.owner.id === actor.id) {
        throw new ForbiddenException('Cannot rate own photo');
      }

      const existing = await manager.findOne(Rating, {
        where: { photo: { id: photo.id }, author: { id: actor.id } },
      });
      if (existing) {
        throw new ConflictException('You have already rated this photo');
      }

      const rating = manager.create(Rating, {
        value: dto.value,
        photo,
        author: actor,
      });
      try {
        await manager.save(rating);
      } catch (error) {
        // гонка: унікальний індекс (photoId, authorId) міг спрацювати між find і save
        if (
          error instanceof QueryFailedError &&
          (error.driverError as { code?: string }).code === PG_UNIQUE_VIOLATION
        ) {
          throw new ConflictException('You have already rated this photo');
        }
        throw error;
      }

      await this.recalculatePhotoRating(manager, photo.id);
      return RatingResponseDto.from(rating);
    });
  }

  /** Оцінки світлини з авторами: список для модератора та адміністратора. */
  async listByPhoto(photoId: string): Promise<RatingResponseDto[]> {
    const photo = await this.photosRepository.findOneBy({ id: photoId });
    if (!photo) {
      throw new NotFoundException('Photo not found');
    }

    const ratings = await this.ratingsRepository.find({
      where: { photo: { id: photo.id } },
      relations: RATING_RELATIONS,
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    return ratings.map((rating) => RatingResponseDto.from(rating));
  }

  /**
   * Видалення оцінки модератором/адміністратором:
   * рядок і агрегати фото перераховуються в одній транзакції.
   */
  async remove(id: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const rating = await manager.findOne(Rating, {
        where: { id },
        relations: { photo: true },
      });
      if (!rating) {
        throw new NotFoundException('Rating not found');
      }

      await manager.delete(Rating, rating.id);
      await this.recalculatePhotoRating(manager, rating.photo.id);
    });
  }

  /** Оновлює середній рейтинг і кількість оцінок світлини в тій самій транзакції. */
  private async recalculatePhotoRating(
    manager: EntityManager,
    photoId: string,
  ): Promise<void> {
    const stats =
      (await manager
        .createQueryBuilder(Rating, 'rating')
        .select('COALESCE(AVG(rating.value), 0)', 'avg')
        .addSelect('COUNT(*)', 'count')
        .where('rating."photoId" = :photoId', { photoId })
        .getRawOne<{ avg: string; count: string }>()) ?? {
        avg: '0',
        count: '0',
      };

    await manager.update(Photo, photoId, {
      ratingAvg: Number(stats.avg),
      ratingCount: Number(stats.count),
    });
  }
}