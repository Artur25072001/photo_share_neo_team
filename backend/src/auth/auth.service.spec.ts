import {
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { getDataSourceToken, getRepositoryToken } from '@nestjs/typeorm';
import argon2 from 'argon2';
import { QueryFailedError } from 'typeorm';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { LoginRequestDto } from './dto/login-request.dto.js';
import { RegisterRequestDto } from './dto/register-request.dto.js';
import { RevokedTokensService } from './revoked-tokens.service.js';
import { makeUser } from '../common/testing/make-user.js';
import { User, UserRole } from '../users/user.entity.js';

const RAW_PASSWORD = 'Password123';
const VALID_REGISTER = {
  name: 'Олена Діденко',
  username: 'lenkadid',
  email: 'lenka@example.com',
  password: RAW_PASSWORD,
} satisfies RegisterRequestDto;

describe('AuthService', () => {
  let service: AuthService;
  let controller: AuthController;
  let usersRepository: {
    findOne: ReturnType<typeof vi.fn>;
    findOneBy: ReturnType<typeof vi.fn>;
    count: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
  };
  let jwtService: {
    signAsync: ReturnType<typeof vi.fn>;
    verifyAsync: ReturnType<typeof vi.fn>;
  };
  let revokedTokensService: {
    revoke: ReturnType<typeof vi.fn>;
    cleanupExpired: ReturnType<typeof vi.fn>;
  };
  let realPasswordHash: string;

  beforeAll(async () => {
    realPasswordHash = await argon2.hash(RAW_PASSWORD);
  });

  beforeEach(async () => {
    usersRepository = {
      findOne: vi.fn(),
      findOneBy: vi.fn(),
      count: vi.fn(),
      create: vi.fn((entity) => entity),
      save: vi.fn(),
    };
    jwtService = {
      signAsync: vi.fn(async (payload) => `token-${payload.sub}`),
      verifyAsync: vi.fn(),
    };
    revokedTokensService = {
      revoke: vi.fn(),
      cleanupExpired: vi.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        AuthService,
        { provide: getRepositoryToken(User), useValue: usersRepository },
        { provide: JwtService, useValue: jwtService },
        // AuthController.logout використовує JwtAuthGuard — для юніт-тестів
        // DataSource не викликається, але має бути у контейнері
        { provide: getDataSourceToken(), useValue: {} },
        {
          provide: RevokedTokensService,
          useValue: revokedTokensService,
        },
      ],
    }).compile();

    service = moduleRef.get(AuthService);
    controller = moduleRef.get(AuthController);
  });

  describe('register: успішні сценарії', () => {
    it('створює користувача з argon2-хешем і повертає дані без passwordHash', async () => {
      usersRepository.findOne.mockResolvedValue(null);
      usersRepository.count.mockResolvedValue(5);
      usersRepository.save.mockImplementation(async (entity) => ({
        ...entity,
        id: '22222222-2222-2222-2222-222222222222',
        createdAt: new Date('2026-12-01T12:00:00.000Z'),
      }));

      const result = await service.register(VALID_REGISTER);

      expect(result).not.toHaveProperty('passwordHash');
      expect(result.username).toBe('lenkadid');
      expect(result.role).toBe(UserRole.User);

      const created = usersRepository.create.mock.calls[0][0] as Record<
        string,
        unknown
      >;
      await expect(
        argon2.verify(created.passwordHash as string, RAW_PASSWORD),
      ).resolves.toBe(true);
      expect(created.passwordHash).not.toBe(RAW_PASSWORD);
    });

    it('надає першому користувачеві роль admin, а наступним — user', async () => {
      usersRepository.findOne.mockResolvedValue(null);
      usersRepository.count.mockResolvedValueOnce(0).mockResolvedValueOnce(3);
      usersRepository.save.mockImplementation(async (entity) => ({
        ...entity,
        id: 'x',
      }));

      const first = await service.register(VALID_REGISTER);
      const second = await service.register({
        ...VALID_REGISTER,
        username: 'second',
        email: 'second@example.com',
      });

      expect(first.role).toBe(UserRole.Admin);
      expect(second.role).toBe(UserRole.User);
    });
  });

  describe('register: помилкові сценарії', () => {
    it('повертає 409, коли username зайнятий', async () => {
      usersRepository.findOne.mockResolvedValue(
        makeUser({ username: 'lenkadid', email: 'other@example.com' }),
      );

      await expect(service.register(VALID_REGISTER)).rejects.toThrow(
        ConflictException,
      );
      expect(usersRepository.save).not.toHaveBeenCalled();
    });

    it('повертає 409, коли email зайнятий', async () => {
      usersRepository.findOne.mockResolvedValue(
        makeUser({ username: 'other', email: 'lenka@example.com' }),
      );

      await expect(service.register(VALID_REGISTER)).rejects.toThrow(
        ConflictException,
      );
    });

    it('повертає 409 при порушенні унікальності на рівні бази (гонка)', async () => {
      usersRepository.findOne.mockResolvedValue(null);
      usersRepository.count.mockResolvedValue(2);
      const driverError = Object.assign(new Error('duplicate key'), {
        code: '23505',
      });
      usersRepository.save.mockRejectedValue(
        new QueryFailedError('INSERT ...', [], driverError),
      );

      await expect(service.register(VALID_REGISTER)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('login', () => {
    it('успішний вхід повертає token та користувача', async () => {
      const user = makeUser({ passwordHash: realPasswordHash });
      usersRepository.findOneBy.mockResolvedValue(user);

      const result = await service.login({
        email: 'lenka@example.com',
        password: RAW_PASSWORD,
      });

      expect(result.token).toContain(user.id);
      expect(result.user.email).toBe(user.email);
      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('JWT підписується з унікальним jti для відкликання через logout', async () => {
      const user = makeUser({ passwordHash: realPasswordHash });
      usersRepository.findOneBy.mockResolvedValue(user);

      await service.login({
        email: 'lenka@example.com',
        password: RAW_PASSWORD,
      });
      await service.login({
        email: 'lenka@example.com',
        password: RAW_PASSWORD,
      });

      const firstPayload = jwtService.signAsync.mock.calls[0][0] as Record<
        string,
        unknown
      >;
      const secondPayload = jwtService.signAsync.mock.calls[1][0] as Record<
        string,
        unknown
      >;
      expect(firstPayload.jti).toEqual(expect.any(String));
      expect(secondPayload.jti).toEqual(expect.any(String));
      expect(firstPayload.jti).not.toBe(secondPayload.jti);
    });

    it('невідомий email — 401', async () => {
      usersRepository.findOneBy.mockResolvedValue(null);

      await expect(
        service.login({ email: 'ghost@example.com', password: RAW_PASSWORD }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('невірний пароль — 401', async () => {
      usersRepository.findOneBy.mockResolvedValue(
        makeUser({ passwordHash: realPasswordHash }),
      );

      await expect(
        service.login({ email: 'lenka@example.com', password: 'WrongPass1' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('забанений користувач — 403', async () => {
      usersRepository.findOneBy.mockResolvedValue(
        makeUser({ passwordHash: realPasswordHash, isActive: false }),
      );

      await expect(
        service.login({ email: 'lenka@example.com', password: RAW_PASSWORD }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('AuthController.login', () => {
    it('встановлює httpOnly-cookie з токеном і повертає користувача', async () => {
      const user = makeUser({ passwordHash: realPasswordHash });
      usersRepository.findOneBy.mockResolvedValue(user);
      const cookie = vi.fn();
      const response = { cookie } as never;

      const result = await controller.login(
        {
          email: 'lenka@example.com',
          password: RAW_PASSWORD,
        } as LoginRequestDto,
        response,
      );

      expect(cookie).toHaveBeenCalledWith(
        'access_token',
        expect.stringContaining(user.id),
        expect.objectContaining({ httpOnly: true }),
      );
      expect(result).not.toHaveProperty('passwordHash');
    });
  });

  describe('logout (POST /api/auth/logout)', () => {
    it('відкликає токен за jti до кінця терміну дії', async () => {
      const exp = Math.floor(Date.now() / 1000) + 3600;
      jwtService.verifyAsync.mockResolvedValue({
        sub: 'user-id',
        jti: 'jti-1',
        exp,
      });

      await service.logout('token');

      expect(revokedTokensService.revoke).toHaveBeenCalledWith(
        'jti-1',
        new Date(exp * 1000),
      );
    });

    it('протермінований/пошкоджений токен не відкликається', async () => {
      jwtService.verifyAsync.mockRejectedValue(new Error('jwt expired'));

      await service.logout('broken-token');

      expect(revokedTokensService.revoke).not.toHaveBeenCalled();
    });
  });

  describe('AuthController.logout', () => {
    it('делегує відкликання та очищає httpOnly-cookie', async () => {
      jwtService.verifyAsync.mockResolvedValue({
        sub: 'user-id',
        jti: 'jti-1',
        exp: Math.floor(Date.now() / 1000) + 3600,
      });
      const clearCookie = vi.fn();
      const response = { clearCookie } as never;

      await controller.logout(
        { cookies: { access_token: 'token' } } as never,
        response,
      );

      expect(revokedTokensService.revoke).toHaveBeenCalledWith(
        'jti-1',
        expect.any(Date),
      );
      expect(clearCookie).toHaveBeenCalledWith(
        'access_token',
        expect.objectContaining({ httpOnly: true, path: '/' }),
      );
    });

    it('токен відсутній — відкликання немає, cookie все одно очищається', async () => {
      const clearCookie = vi.fn();
      const response = { clearCookie } as never;

      await controller.logout({ cookies: {} } as never, response);

      expect(revokedTokensService.revoke).not.toHaveBeenCalled();
      expect(clearCookie).toHaveBeenCalledWith(
        'access_token',
        expect.anything(),
      );
    });
  });
});
