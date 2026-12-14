import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

const TAG_PATTERN = /^[\p{L}\p{N}_-]{1,50}$/u;

function trimString({ value }: { value: unknown }) {
  return typeof value === 'string' ? value.trim() : value;
}

/**
 * multipart-поля приходять або як один рядок, або як масив рядків;
 * нормалізуємо кожен тег (trim + нижній регістр) і прибираємо дублікати.
 */
function normalizeTags({ value }: { value: unknown }) {
  if (value === undefined || value === null) {
    return value;
  }
  const raw = Array.isArray(value) ? value : [value];
  const normalized = raw
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.length > 0);
  return [...new Set(normalized)];
}

export class CreatePhotoRequestDto {
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @Transform(normalizeTags)
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(5)
  @Matches(TAG_PATTERN, { each: true })
  tags?: string[];
}