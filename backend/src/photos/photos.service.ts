import { In, QueryFailedError, Repository } from 'typeorm';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  CloudinaryService,
  type UploadableFile,
} from '../cloudinary/cloudinary.service.js';
import { TransformationsService } from '../transformations/transformations.service.js';
import { User, UserRole } from '../users/user.entity.js';
import {
  ListPhotosQueryDto,
  PHOTOS_DEFAULT_LIMIT,
  PHOTOS_DEFAULT_PAGE,
} from './dto/list-photos-query.dto.js';
import type { PhotoUrlsDto } from './dto/photo-response.dto.js';
import { PhotoResponseDto } from './dto/photo-response.dto.js';
import { CreatePhotoRequestDto } from './dto/create-photo-request.dto.js';
import { UpdatePhotoRequestDto } from './dto/update-photo-request.dto.js';
import { Photo } from './photo.entity.js';
import { Tag } from './tag.entity.js';

export const MAX_TAGS_PER_PHOTO = 5;

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PhotosListResponse {
  items: PhotoResponseDto[];
  meta: PaginationMeta;
}

const PG_UNIQUE_VIOLATION = '23505';

const PHOTO_RELATIONS = { owner: true, tags: true } as const;

/** Екранує символи-шаблони LIKE/ILIKE, щоб користувач шукав літерал, а не маску. */
function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

@Injectable()
export class PhotosService {
  constructor(
    @InjectRepository(Photo)
    private readonly photosRepository: Repository<Photo>,
    @InjectRepository(Tag)
    private readonly tagsRepository: Repository<Tag>,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly cloudinaryService: CloudinaryService,
    private readonly transformationsService: TransformationsService,
  ) {}

  async create(
    dto: CreatePhotoRequestDto,
    file: UploadableFile,
    owner: User,
  ): Promise<PhotoResponseDto> {
    // ліміт тегів перевіряємо до upload — не тягнемо файл у Cloudinary
    // заради запиту, який все одно буде відхилено
    const tagNames = [...new Set(dto.tags ?? [])];
    if (tagNames.length > MAX_TAGS_PER_PHOTO) {
      throw new BadRequestException(`Не більше ${MAX_TAGS_PER_PHOTO} тегів`);
    }

    const uploaded = await this.cloudinaryService.upload(file);

    try {
      const tags = await this.resolveTags(tagNames);
      const saved = await this.photosRepository.save(
        this.photosRepository.create({
          imageUrl: uploaded.url,
          publicId: uploaded.publicId,
          description: dto.description?.trim() || null,
          owner,
          tags,
        }),
      );
      return await this.findOne(saved.id);
    } catch (error) {
      // не лишаємо осиротілий файл у Cloudinary, якщо запис у базі не вдався;
      // невдаче самого видалення не перекриває початкову помилку
      try {
        await this.cloudinaryService.delete(uploaded.publicId);
      } catch {
        // файл міг залишитись у сховищі — не критично
      }
      throw error;
    }
  }

  /**
   * Стрічка світлин з пошуком і фільтрами.
   *
   * - `search` — за описом і назвами тегів (ILIKE, без урахування регістру);
   * - `tag` — точна назва тегу;
   * - `sort=rating|date` та `order=asc|desc` (за замовчуванням дата, новіші першими);
   * - `author` — username автора, доступно лише moderator/admin (інакше 403);
   * - `ownerId` — внутрішній фільтр галереї профілю.
   *
   * Пагінація працює разом з усіма фільтрами.
   */
  async findAll(
    query: ListPhotosQueryDto,
    ownerId?: string,
    actor?: User,
  ): Promise<PhotosListResponse> {
    const page = query.page ?? PHOTOS_DEFAULT_PAGE;
    const limit = query.limit ?? PHOTOS_DEFAULT_LIMIT;

    const search = query.search?.trim() ?? '';
    const tag = query.tag?.trim().toLowerCase() ?? '';
    const author = query.author?.trim().toLowerCase() ?? '';

    const queryBuilder = this.photosRepository
      .createQueryBuilder('photo')
      .leftJoinAndSelect('photo.owner', 'owner')
      .leftJoinAndSelect('photo.tags', 'tag')
      .orderBy(
        query.sort === 'rating' ? 'photo.ratingAvg' : 'photo.createdAt',
        query.order === 'asc' ? 'ASC' : 'DESC',
      )
      // стабільний порядок для світлин з однаковою датою або рейтингом
      .addOrderBy('photo.id', 'ASC')
      .take(limit)
      .skip((page - 1) * limit);

    if (ownerId) {
      queryBuilder.andWhere('owner.id = :ownerId', { ownerId });
    }

    if (tag) {
      queryBuilder.andWhere('tag.name = :tag', { tag });
    }

    if (search) {
      const searchPattern = `%${escapeLikePattern(search)}%`;
      queryBuilder.andWhere(
        '(photo.description ILIKE :searchPattern ESCAPE \'\\\' OR tag.name ILIKE :searchPattern ESCAPE \'\\\' )',
        { searchPattern },
      );
    }

    if (author) {
      this.assertCanFilterByAuthor(actor);
      const authorUser =
        await this.usersRepository.findOneBy({ username: author });
      if (!authorUser) {
        throw new NotFoundException('Author not found');
      }
      queryBuilder.andWhere('owner.id = :authorId', {
        authorId: authorUser.id,
      });
    }

    const [photos, total] = await queryBuilder.getManyAndCount();

    return {
      items: photos.map((photo) => this.toDto(photo)),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string): Promise<PhotoResponseDto> {
    const photo = await this.photosRepository.findOne({
      where: { id },
      relations: PHOTO_RELATIONS,
    });
    if (!photo) {
      throw new NotFoundException('Photo not found');
    }
    return this.toDto(photo);
  }

  async update(
    id: string,
    dto: UpdatePhotoRequestDto,
    actor: User,
  ): Promise<PhotoResponseDto> {
    const photo = await this.getOwnedPhotoOrThrow(id, actor);
    photo.description = dto.description.trim() || null;

    await this.photosRepository.save(photo);
    return await this.findOne(id);
  }

  async remove(id: string, actor: User): Promise<void> {
    const photo = await this.getOwnedPhotoOrThrow(id, actor);

    // спочатку видаляємо запис у базі, потім файл у Cloudinary:
    // «битий» запис гірший за зайвий файл у сховищі
    await this.photosRepository.delete(photo.id);
    await this.cloudinaryService.delete(photo.publicId);
  }

  /** Світлину може змінювати лише власник або адміністратор. */
  private async getOwnedPhotoOrThrow(id: string, actor: User): Promise<Photo> {
    const photo = await this.photosRepository.findOne({
      where: { id },
      relations: { owner: true },
    });
    if (!photo) {
      throw new NotFoundException('Photo not found');
    }
    if (photo.owner.id !== actor.id && actor.role !== UserRole.Admin) {
      throw new ForbiddenException(
        'Only the owner or an admin can modify this photo',
      );
    }
    return photo;
  }

  /** Фільтр за автором — службова функція модерації, звичайним користувачам 403. */
  private assertCanFilterByAuthor(actor: User | undefined): void {
    if (
      !actor ||
      (actor.role !== UserRole.Moderator && actor.role !== UserRole.Admin)
    ) {
      throw new ForbiddenException(
        'Author filter is available only to moderator and admin',
      );
    }
  }

  private toDto(photo: Photo): PhotoResponseDto {
    const urls = {} as PhotoUrlsDto;
    for (const name of this.transformationsService.list()) {
      urls[name] = this.transformationsService.buildUrl(photo.publicId, name);
    }
    return PhotoResponseDto.from(photo, urls);
  }

  /**
   * Готові теги перевикористовуються; відсутні створюються.
   * Ліміт перевіряємо і в сервісі — бізнес-правило не залежить від HTTP-валідації.
   */
  private async resolveTags(names: string[]): Promise<Tag[]> {
    const unique = [...new Set(names)];
    if (unique.length > MAX_TAGS_PER_PHOTO) {
      throw new BadRequestException(`Не більше ${MAX_TAGS_PER_PHOTO} тегів`);
    }

    const existing = await this.tagsRepository.findBy({ name: In(unique) });
    const missing = unique.filter(
      (name) => !existing.some((tag) => tag.name === name),
    );

    const created: Tag[] = [];
    for (const name of missing) {
      try {
        created.push(
          await this.tagsRepository.save(this.tagsRepository.create({ name })),
        );
      } catch (error) {
        // інший запит міг створити той самий тег між find і save — перевикористовуємо
        if (
          error instanceof QueryFailedError &&
          (error.driverError as { code?: string }).code === PG_UNIQUE_VIOLATION
        ) {
          const concurrent = await this.tagsRepository.findOneBy({ name });
          if (concurrent) {
            created.push(concurrent);
            continue;
          }
        }
        throw error;
      }
    }

    return [...existing, ...created];
  }
}