import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { makeUser } from '../common/testing/make-user.js';
import type { User } from './user.entity.js';
import { UsersService } from './users.service.js';

const OTHER_USER_ID = '33333333-3333-3333-3333-333333333333';

function makeService() {
  const usersRepository = {
    findOneBy: vi.fn(),
    save: vi.fn(async (user: User) => user),
  };
  const photosService = {
    findAll: vi.fn(),
  };
  const service = new UsersService(usersRepository as never, photosService as never);
  return { service, usersRepository, photosService };
}

describe('UsersService', () => {
  describe('updateMe (PUT /api/users/me)', () => {
    it('змінює дозволені поля свого профілю', async () => {
      const { service, usersRepository } = makeService();
      const user = makeUser();
      usersRepository.findOneBy.mockResolvedValue(null);
      usersRepository.save.mockImplementation(async (entity) => entity);

      const result = await service.updateMe(
        { name: 'Нове Імʼя', username: 'newusername' },
        user,
      );

      expect(result.name).toBe('Нове Імʼя');
      expect(result.username).toBe('newusername');
      expect(result.role).toBe(user.role);
      expect(result.isActive).toBe(true);
    });

    it('той самий username не викликає конфлікт', async () => {
      const { service, usersRepository } = makeService();
      const user = makeUser();
      usersRepository.save.mockImplementation(async (entity) => entity);

      await service.updateMe({ username: user.username }, user);

      // findOneBy зайвий раз не перевіряється, бо username не змінюється
      expect(usersRepository.findOneBy).not.toHaveBeenCalled();
    });

    it('зайнятий username — 409', async () => {
      const { service, usersRepository } = makeService();
      usersRepository.findOneBy.mockResolvedValue(makeUser({ id: OTHER_USER_ID }));

      await expect(
        service.updateMe({ username: 'taken' }, makeUser()),
      ).rejects.toThrow(ConflictException);
    });

    it('порожній запит нічого не змінює', async () => {
      const { service, usersRepository } = makeService();
      const user = makeUser();
      usersRepository.save.mockImplementation(async (entity) => entity);

      const result = await service.updateMe({}, user);

      expect(result.name).toBe(user.name);
      expect(result.username).toBe(user.username);
      expect(usersRepository.save).toHaveBeenCalledWith(user);
    });
  });

  describe('getPublicProfile (GET /api/users/:username)', () => {
    it('повертає профіль, кількість світлин і галерею без email', async () => {
      const { service, usersRepository, photosService } = makeService();
      const user = makeUser();
      usersRepository.findOneBy.mockResolvedValue(user);
      photosService.findAll.mockResolvedValue({
        items: [],
        meta: { page: 1, limit: 20, total: 7, totalPages: 1 },
      });

      const result = await service.getPublicProfile('lenkadid', {});

      expect(result.username).toBe(user.username);
      expect(result.name).toBe(user.name);
      expect(result.photoCount).toBe(7);
      expect(result).not.toHaveProperty('email');
      expect(result).not.toHaveProperty('passwordHash');
      expect(result).not.toHaveProperty('role');
      expect(result).not.toHaveProperty('isActive');
    });

    it('регістр та пробіли у username уніфікуються', async () => {
      const { service, usersRepository, photosService } = makeService();
      usersRepository.findOneBy.mockResolvedValue(makeUser());
      photosService.findAll.mockResolvedValue({
        items: [],
        meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
      });

      await service.getPublicProfile('  LenkaDid ', {});

      expect(usersRepository.findOneBy).toHaveBeenCalledWith({
        username: 'lenkadid',
      });
    });

    it('неіснуючий username — 404', async () => {
      const { service, usersRepository } = makeService();
      usersRepository.findOneBy.mockResolvedValue(null);

      await expect(
        service.getPublicProfile('nobody', {}),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('setStatus (PATCH /api/users/:id/status)', () => {
    it('адміністратор банить користувача', async () => {
      const { service, usersRepository } = makeService();
      const victim = makeUser({ id: OTHER_USER_ID });
      usersRepository.findOneBy.mockResolvedValue(victim);
      usersRepository.save.mockImplementation(async (entity) => entity);

      const result = await service.setStatus(
        OTHER_USER_ID,
        false,
        makeUser({ role: 'admin' as const }),
      );

      expect(result.isActive).toBe(false);
    });

    it('адміністратор не може заблокувати себе (400)', async () => {
      const { service } = makeService();
      const admin = makeUser({ role: 'admin' as const });

      await expect(service.setStatus(admin.id, false, admin)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('неіснуючий користувач — 404', async () => {
      const { service, usersRepository } = makeService();
      usersRepository.findOneBy.mockResolvedValue(null);

      await expect(
        service.setStatus(
          OTHER_USER_ID,
          false,
          makeUser({ role: 'admin' as const }),
        ),
      ).rejects.toThrow(NotFoundException);
    });
  });
});