import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export const PHOTOS_DEFAULT_PAGE = 1;
export const PHOTOS_DEFAULT_LIMIT = 20;
export const PHOTOS_MAX_LIMIT = 100;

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
}