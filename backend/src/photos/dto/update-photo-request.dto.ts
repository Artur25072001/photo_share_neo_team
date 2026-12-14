import { Transform } from 'class-transformer';
import { IsString, MaxLength } from 'class-validator';

function trimString({ value }: { value: unknown }) {
  return typeof value === 'string' ? value.trim() : value;
}

/**
 * PUT /api/photos/:id редагує лише опис — єдине поле, дозволене критеріями.
 * Порожній рядок очищає опис (у базі зберігається null).
 */
export class UpdatePhotoRequestDto {
  @Transform(trimString)
  @IsString()
  @MaxLength(1000)
  description: string;
}