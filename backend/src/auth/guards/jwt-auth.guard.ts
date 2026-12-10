import {
  CanActivate,
  Injectable,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectDataSource } from '@nestjs/typeorm';
import type { Request } from 'express';
import { DataSource } from 'typeorm';
import { AUTH_COOKIE_NAME } from '../../common/constants.js';
import { User } from '../../users/user.entity.js';

interface AuthRequest extends Request {
  user?: User;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const token = request.cookies?.[AUTH_COOKIE_NAME] as string | undefined;
    if (!token) {
      throw new UnauthorizedException('Authentication required');
    }

    let payload: { sub: string };
    try {
      payload = await this.jwtService.verifyAsync<{ sub: string }>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    const user = await this.dataSource
      .getRepository(User)
      .findOneBy({ id: payload.sub });
    if (!user) {
      throw new UnauthorizedException('Invalid or expired token');
    }
    if (!user.isActive) {
      throw new UnauthorizedException('Account is banned');
    }

    request.user = user;
    return true;
  }
}
