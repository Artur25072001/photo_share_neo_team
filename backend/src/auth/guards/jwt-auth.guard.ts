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
import { RevokedToken } from '../revoked-token.entity.js';

interface AuthRequest extends Request {
  user?: User;
}

/** Payload JWT, який підписується під час входу. */
export interface TokenPayload {
  sub: string;
  username?: string;
  /** Унікальний ідентифікатор токена — за ним працює чорний список logout. */
  jti?: string;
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

    let payload: TokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<TokenPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    // токен могли відкликати через logout — звіряємо з чорним списком
    if (payload.jti) {
      const revoked = await this.dataSource
        .getRepository(RevokedToken)
        .findOneBy({ jti: payload.jti });
      if (revoked) {
        throw new UnauthorizedException('Token is revoked');
      }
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
