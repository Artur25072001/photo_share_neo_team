import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import argon2 from 'argon2';
import { QueryFailedError, Repository } from 'typeorm';
import { UserResponseDto } from '../common/dto/user-response.dto.js';
import { User, UserRole } from '../users/user.entity.js';
import { RegisterRequestDto } from './dto/register-request.dto.js';
import { LoginRequestDto } from './dto/login-request.dto.js';

const PG_UNIQUE_VIOLATION = '23505';

export interface LoginResult {
  token: string;
  user: UserResponseDto;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterRequestDto): Promise<UserResponseDto> {
    const existing = await this.usersRepository.findOne({
      where: [{ username: dto.username }, { email: dto.email }],
      select: { id: true, username: true, email: true },
    });
    if (existing) {
      throw new ConflictException(
        existing.username === dto.username || existing.email === dto.email
          ? 'Username or email is already taken'
          : 'Unexpected conflict error',
      );
    }

    const isFirstUser = (await this.usersRepository.count()) === 0;
    const passwordHash = await argon2.hash(dto.password);

    const user = this.usersRepository.create({
      name: dto.name,
      username: dto.username,
      email: dto.email,
      passwordHash,
      role: isFirstUser ? UserRole.Admin : UserRole.User,
    });

    try {
      const saved = await this.usersRepository.save(user);
      return UserResponseDto.from(saved);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === PG_UNIQUE_VIOLATION
      ) {
        throw new ConflictException('Username or email is already taken');
      }
      throw error;
    }
  }

  async login(dto: LoginRequestDto): Promise<LoginResult> {
    const user = await this.usersRepository.findOneBy({ email: dto.email });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatches = await argon2.verify(
      user.passwordHash,
      dto.password,
    );
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) {
      throw new ForbiddenException('Account is banned');
    }

    const token = await this.jwtService.signAsync({
      sub: user.id,
      username: user.username,
    });

    return { token, user: UserResponseDto.from(user) };
  }
}
