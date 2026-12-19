import { User, UserRole } from '../../users/user.entity.js';

export function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: '11111111-1111-1111-1111-111111111111',
    name: 'Олена Діденко',
    username: 'lenkadid',
    email: 'lenka@example.com',
    passwordHash: 'irrelevant',
    role: UserRole.User,
    isActive: true,
    createdAt: new Date('2026-11-01T12:00:00.000Z'),
    ...overrides,
  } as User;
}
