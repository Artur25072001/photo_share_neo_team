import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';

function trimString({ value }: { value: unknown }) {
  return typeof value === 'string' ? value.trim() : value;
}

function trimAndLowercase({ value }: { value: unknown }) {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

export class RegisterRequestDto {
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @Length(2, 100)
  name: string;

  @Transform(trimAndLowercase)
  @IsString()
  @Matches(/^[a-z0-9_]{3,20}$/, {
    message:
      'username: 3-20 символів: латинські літери в нижньому регістрі, цифри або _',
  })
  username: string;

  @Transform(trimAndLowercase)
  @IsEmail({}, { message: 'email має бути коректною адресою' })
  @MaxLength(254)
  email: string;

  @IsString()
  @Length(8, 128, { message: 'password: від 8 до 128 символів' })
  @Matches(/[A-Za-z]/, { message: 'password: хоча б одна літера' })
  @Matches(/\d/, { message: 'password: хоча б одна цифра' })
  password: string;
}
