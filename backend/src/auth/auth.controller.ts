import {
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { UserResponseDto } from '../common/dto/user-response.dto.js';
import { LoginRequestDto } from './dto/login-request.dto.js';
import { RegisterRequestDto } from './dto/register-request.dto.js';
import {
  AUTH_COOKIE_NAME,
  accessTokenCookieOptions,
  clearAuthCookie,
} from './cookies.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterRequestDto): Promise<UserResponseDto> {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(200)
  async login(
    @Body() dto: LoginRequestDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UserResponseDto> {
    const { token, user } = await this.authService.login(dto);
    res.cookie(AUTH_COOKIE_NAME, token, accessTokenCookieOptions());
    return user;
  }

  /** Вихід: токен потрапляє у чорний список, cookie очищається. */
  @Post('logout')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const token = request.cookies?.[AUTH_COOKIE_NAME] as string | undefined;
    if (token) {
      await this.authService.logout(token);
    }
    clearAuthCookie(res);
  }
}
