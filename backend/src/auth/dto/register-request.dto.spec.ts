import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RegisterRequestDto } from './register-request.dto.js';

async function errorsOf(payload: Record<string, unknown>) {
  const dto = plainToInstance(RegisterRequestDto, payload);
  return validate(dto, { whitelist: true, forbidNonWhitelisted: true });
}

describe('RegisterRequestDto (валідація полів)', () => {
  it('приймає коректні дані та нормалізує email/username у нижній регістр', async () => {
    const dto = plainToInstance(RegisterRequestDto, {
      name: 'Олена',
      username: 'LENKA_did',
      email: 'LeNkA@Example.COM',
      password: 'Password123',
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
    expect(dto.email).toBe('lenka@example.com');
    expect(dto.username).toBe('lenka_did');
  });

  it('відхиляє короткий username з неприпустимими символами', async () => {
    const errors = await errorsOf({
      name: 'Олена',
      username: 'Ів',
      email: 'a@b.co',
      password: 'Password123',
    });
    expect(errors.length).toBeGreaterThan(0);
  });

  it('відхиляє некоректний email', async () => {
    const errors = await errorsOf({
      name: 'Олена',
      username: 'olenka',
      email: 'не-пошта',
      password: 'Password123',
    });
    expect(errors.length).toBeGreaterThan(0);
  });

  it('відхиляє пароль без цифр', async () => {
    const errors = await errorsOf({
      name: 'Олена',
      username: 'olenka',
      email: 'a@b.co',
      password: 'onlyletters',
    });
    expect(errors.length).toBeGreaterThan(0);
  });

  it('відхиляє пароль без літер', async () => {
    const errors = await errorsOf({
      name: 'Олена',
      username: 'olenka',
      email: 'a@b.co',
      password: '12345678',
    });
    expect(errors.length).toBeGreaterThan(0);
  });

  it('відхиляє короткий пароль', async () => {
    const errors = await errorsOf({
      name: 'Олена',
      username: 'olenka',
      email: 'a@b.co',
      password: 'P4s',
    });
    expect(errors.length).toBeGreaterThan(0);
  });

  it('відхиляє порожнє імʼя', async () => {
    const errors = await errorsOf({
      name: '   ',
      username: 'olenka',
      email: 'a@b.co',
      password: 'Password123',
    });
    expect(errors.length).toBeGreaterThan(0);
  });

  it('відхиляє зайві поля (forbidNonWhitelisted)', async () => {
    const errors = await errorsOf({
      name: 'Олена',
      username: 'olenka',
      email: 'a@b.co',
      password: 'Password123',
      role: 'admin',
    });
    expect(errors.some((error) => error.property === 'role')).toBe(true);
  });
});
