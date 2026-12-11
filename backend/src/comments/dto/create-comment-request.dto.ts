import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

function trimString({ value }: { value: unknown }) {
  return typeof value === 'string' ? value.trim() : value;
}

export class CreateCommentRequestDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty({ message: 'Коментар не може бути порожнім' })
  @MaxLength(2000)
  text: string;
}