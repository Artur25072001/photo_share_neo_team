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

@Injectable()
export class PhotosService {
  constructor(
    @InjectRepository(Photo)
    private readonly photosRepository: Repository<Photo>,
    @InjectRepository(Tag)
    private readonly tagsRepository: Repository<Tag>,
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

  // __CHUNK2__

  async findAll(
    query: ListPhotosQueryDto,
    ownerId?: string,
  ): Promise<PhotosListResponse> {
    const page = query.page ?? PHOTOS_DEFAULT_PAGE;
    const limit = query.limit ?? PHOTOS_DEFAULT_LIMIT;

    const [photos, total] = await this.photosRepository.findAndCount({
      relations: PHOTO_RELATIONS,
      order: { createdAt: 'DESC' },
      take: limit,
      skip: (page - 1) * limit,
      ...(ownerId ? { where: { owner: { id: ownerId } } } : {}),
    });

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