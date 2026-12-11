import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { UserResponseDto } from '../common/dto/user-response.dto.js';
import {
  ListPhotosQueryDto,
} from '../photos/dto/list-photos-query.dto.js';
import type {
  PaginationMeta,
  PhotosListResponse,
} from '../photos/photos.service.js';
import { PhotosService } from '../photos/photos.service.js';
import { User } from './user.entity.js';
import { UpdateMeRequestDto } from './dto/update-me-request.dto.js';

const PG_UNIQUE_VIOLATION = '23505';

export interface PublicProfileResponse {
  username: string;
  name: string;
  createdAt: Date;
  photoCount: number;
  photos: PhotosListResponse['items'];
  meta: PaginationMeta;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly photosService: PhotosService,
  ) {}

  /** Редагування власного профілю: лише name та username. */
  async updateMe(dto: UpdateMeRequestDto, user: User): Promise<UserResponseDto> {
    if (dto.username !== undefined && dto.username !== user.username) {
      const taken = await this.usersRepository.findOneBy({
        username: dto.username,
      });
      if (taken) {
        throw new ConflictException('Username is already taken');
      }
    }

    if (dto.name !== undefined) {
      user.name = dto.name;
    }
    if (dto.username !== undefined) {
      user.username = dto.username;
    }

    try {
      const saved = await this.usersRepository.save(user);
      return UserResponseDto.from(saved);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === PG_UNIQUE_VIOLATION
      ) {
        throw new ConflictException('Username is already taken');
      }
      throw error;
    }
  }

  /** Публічний профіль: без email, passwordHash, role та isActive. */
  async getPublicProfile(
    username: string,
    query: ListPhotosQueryDto,
  ): Promise<PublicProfileResponse> {
    const user = await this.usersRepository.findOneBy({
      username: username.trim().toLowerCase(),
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const photos = await this.photosService.findAll(query, user.id);
    return {
      username: user.username,
      name: user.name,
      createdAt: user.createdAt,
      photoCount: photos.meta.total,
      photos: photos.items,
      meta: photos.meta,
    };
  }

  /** Бан/розбан: лише адміністратор; власний статус змінювати не може. */
  async setStatus(
    id: string,
    isActive: boolean,
    admin: User,
  ): Promise<UserResponseDto> {
    if (id === admin.id) {
      throw new BadRequestException('Admin cannot change own status');
    }
    const user = await this.usersRepository.findOneBy({ id });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.isActive = isActive;
    const saved = await this.usersRepository.save(user);
    return UserResponseDto.from(saved);
  }
}