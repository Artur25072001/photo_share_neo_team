import { Transform } from 'class-transformer';
import {
  IsOptional,
  IsString,
  Length,
  Matches,
} from 'class-validator';

function trimString({ value }: { value: unknown }) {
  return typeof value === 'string' ? value.trim() : value;
}

function trimAndLowercase({ value }: { value: unknown }) {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

/**
 * Редагування власного профілю: лише name та username.
 * email, role та isActive сюди не входять — зайві поля відхиляє ValidationPipe.
 */
export class UpdateMeRequestDto {
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @Length(2, 100)
  name?: string;

  @Transform(trimAndLowercase)
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9_]{3,20}$/, {
    message:
      'username: 3-20 символів: латинські літери в нижньому регістрі, цифри або _',
  })
  username?: string;
}