import { UsersController } from './users.controller.js';
import { makeUser } from '../common/testing/make-user.js';

function makeController() {
  const usersService = {
    updateMe: vi.fn(),
    getPublicProfile: vi.fn(),
    setStatus: vi.fn(),
  };
  const controller = new UsersController(usersService as never);
  return { controller, usersService };
}

describe('UsersController', () => {
  it('GET /api/users/me повертає дані поточного користувача без passwordHash', () => {
    const { controller } = makeController();
    const user = makeUser({ passwordHash: 'secret-hash' });
    const result = controller.getMe(user);

    expect(result).toEqual({
      id: user.id,
      name: user.name,
      username: user.username,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
    });
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('PUT /api/users/me делегує сервісу', async () => {
    const { controller, usersService } = makeController();
    const user = makeUser();
    const dto = { name: 'Нове Імʼя' };

    await controller.updateMe(user, dto);

    expect(usersService.updateMe).toHaveBeenCalledWith(dto, user);
  });

  it('GET /api/users/:username передає username та query', async () => {
    const { controller, usersService } = makeController();

    await controller.getPublicProfile('LenkaDid', { page: 1, limit: 10 });

    expect(usersService.getPublicProfile).toHaveBeenCalledWith('LenkaDid', {
      page: 1,
      limit: 10,
    });
  });

  it('PATCH /api/users/:id/status передає id, dto та адміна', async () => {
    const { controller, usersService } = makeController();
    const admin = makeUser({ role: 'admin' as const });

    await controller.setStatus(
      '33333333-3333-3333-3333-333333333333',
      admin,
      { isActive: false },
    );

    expect(usersService.setStatus).toHaveBeenCalledWith(
      '33333333-3333-3333-3333-333333333333',
      false,
      admin,
    );
  });
});
