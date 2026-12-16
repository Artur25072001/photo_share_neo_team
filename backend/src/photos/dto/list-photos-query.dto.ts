import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export const PHOTOS_DEFAULT_PAGE = 1;
export const PHOTOS_DEFAULT_LIMIT = 20;
export const PHOTOS_MAX_LIMIT = 100;

export type PhotoSortField = 'date' | 'rating';
export type PhotoSortOrder = 'asc' | 'desc';

export class ListPhotosQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PHOTOS_MAX_LIMIT)
  limit?: number;

  /** Пошук за описом світлини та назвами тегів. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  /** Точна назва тегу (у нижньому регістрі). */
  @IsOptional()
  @IsString()
  @MaxLength(50)
  tag?: string;

  /** Поле сортування: date (за замовчуванням) або rating. */
  @IsOptional()
  @IsIn(['date', 'rating'])
  sort?: PhotoSortField;

  /** Напрямок сортування: desc (за замовчуванням) або asc. */
  @IsOptional()
  @IsIn(['asc', 'desc'])
  order?: PhotoSortOrder;

  /** Username автора; фільтр доступний лише moderator і admin. */
  @IsOptional()
  @IsString()
  @MaxLength(20)
  author?: string;
}