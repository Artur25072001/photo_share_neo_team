import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class LoginRequestDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: 'email має бути коректною адресою' })
  @MaxLength(254)
  email: string;

  @IsString()
  @IsNotEmpty({ message: 'password є обовʼязковим' })
  password: string;
}
