import { UsersController } from './users.controller.js';
import { makeUser } from '../common/testing/make-user.js';

describe('UsersController', () => {
  const controller = new UsersController();

  it('GET /api/users/me повертає дані поточного користувача без passwordHash', () => {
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
});
