import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard.js';
import type { UploadableFile } from '../cloudinary/cloudinary.service.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { OptionalCurrentUser } from '../common/decorators/optional-current-user.decorator.js';
import type { User } from '../users/user.entity.js';
import { CreatePhotoRequestDto } from './dto/create-photo-request.dto.js';
import { ListPhotosQueryDto } from './dto/list-photos-query.dto.js';
import type { PhotoResponseDto } from './dto/photo-response.dto.js';
import { UpdatePhotoRequestDto } from './dto/update-photo-request.dto.js';
import type { PhotosListResponse } from './photos.service.js';
import { PhotosService } from './photos.service.js';

@Controller('photos')
export class PhotosController {
  constructor(private readonly photosService: PhotosService) {}

  /** Завантаження світлини: доступно лише авторизованому користувачу. */
  @Post()
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  async create(
    @CurrentUser() user: User,
    @UploadedFile() file: UploadableFile | undefined,
    @Body() dto: CreatePhotoRequestDto,
  ): Promise<PhotoResponseDto> {
    if (!file) {
      throw new BadRequestException('Файл обовʼязковий');
    }
    return this.photosService.create(dto, file, user);
  }

  /**
   * Стрічка світлин з пагінацією, пошуком і фільтрами — публічний маршрут.
   * Авторизація необовʼязкова: `author` фільтр вимагає moderator/admin,
   * тому анонімний запит з цим параметром отримує 403.
   */
  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  findAll(
    @Query() query: ListPhotosQueryDto,
    @OptionalCurrentUser() actor?: User,
  ): Promise<PhotosListResponse> {
    return this.photosService.findAll(query, undefined, actor);
  }

  /** Світлина з тегами та автором. Публічний маршрут. */
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<PhotoResponseDto> {
    return this.photosService.findOne(id);
  }

  /** Редагування опису: власник або адміністратор. */
  @Put(':id')
  @UseGuards(JwtAuthGuard)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
    @Body() dto: UpdatePhotoRequestDto,
  ): Promise<PhotoResponseDto> {
    return this.photosService.update(id, dto, user);
  }

  /** Видалення світлини: власник або адміністратор; файл прибирається з Cloudinary. */
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<void> {
    return this.photosService.remove(id, user);
  }
}