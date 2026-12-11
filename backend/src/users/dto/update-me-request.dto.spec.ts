import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateMeRequestDto } from './update-me-request.dto.js';

async function errorsOf(payload: Record<string, unknown>) {
  const dto = plainToInstance(UpdateMeRequestDto, payload);
  return validate(dto, { whitelist: true, forbidNonWhitelisted: true });
}

describe('UpdateMeRequestDto (редагування власного профілю)', () => {
  it('приймає нові name та username, нормалізує username', async () => {
    const dto = plainToInstance(UpdateMeRequestDto, {
      name: 'Олена Діденко',
      username: 'LENKA_did',
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
    expect(dto.username).toBe('lenka_did');
  });

  it('обидва поля необовʼязкові', async () => {
    const errors = await errorsOf({});
    expect(errors).toHaveLength(0);
  });

  it('відхиляє некоректний username', async () => {
    const errors = await errorsOf({ username: 'Ленка!' });
    expect(errors.length).toBeGreaterThan(0);
  });

  it('відхиляє занадто коротке імʼя', async () => {
    const errors = await errorsOf({ name: 'Я' });
    expect(errors.length).toBeGreaterThan(0);
  });

  it('роль не можна змінити цим запитом (зайве поле)', async () => {
    const errors = await errorsOf({ role: 'admin' });
    expect(errors.some((error) => error.property === 'role')).toBe(true);
  });

  it('isActive не можна змінити цим запитом (зайве поле)', async () => {
    const errors = await errorsOf({ isActive: false });
    expect(errors.some((error) => error.property === 'isActive')).toBe(true);
  });

  it('email не можна змінити цим запитом (зайве поле)', async () => {
    const errors = await errorsOf({ email: 'new@example.com' });
    expect(errors.some((error) => error.property === 'email')).toBe(true);
  });
});