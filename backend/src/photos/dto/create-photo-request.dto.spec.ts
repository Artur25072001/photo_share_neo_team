import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreatePhotoRequestDto } from './create-photo-request.dto.js';

async function errorsOf(payload: Record<string, unknown>) {
  const dto = plainToInstance(CreatePhotoRequestDto, payload);
  return validate(dto, { whitelist: true, forbidNonWhitelisted: true });
}

describe('CreatePhotoRequestDto (валідація полів multipart-форми)', () => {
  it('приймає коректні дані: опис і до 5 тегів', async () => {
    const dto = plainToInstance(CreatePhotoRequestDto, {
      description: 'Мій сад',
      tags: ['сад', 'літо'],
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
    expect(dto.tags).toEqual(['сад', 'літо']);
  });

  it('рядок tags перетворюється на масив', async () => {
    const dto = plainToInstance(CreatePhotoRequestDto, { tags: 'Літо' });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
    expect(dto.tags).toEqual(['літо']);
  });

  it('нормалізує теги: trim, нижній регістр, без дублікатів', async () => {
    const dto = plainToInstance(CreatePhotoRequestDto, {
      tags: [' Літо ', 'ЛІТО', 'море'],
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
    expect(dto.tags).toEqual(['літо', 'море']);
  });

  it('відхиляє 6 тегів (400)', async () => {
    const errors = await errorsOf({
      tags: ['a', 'b', 'c', 'd', 'e', 'f'],
    });
    expect(errors.length).toBeGreaterThan(0);
  });

  it('відхиляє тег з неприпустимими символами', async () => {
    const errors = await errorsOf({ tags: ['природа!'] });
    expect(errors.length).toBeGreaterThan(0);
  });

  it('відхиляє опис довший за 1000 символів', async () => {
    const errors = await errorsOf({ description: 'x'.repeat(1001) });
    expect(errors.length).toBeGreaterThan(0);
  });

  it('опис і теги необовʼязкові', async () => {
    const errors = await errorsOf({});
    expect(errors).toHaveLength(0);
  });

  it('відхиляє зайві поля (forbidNonWhitelisted)', async () => {
    const errors = await errorsOf({ ownerId: 'hack' });
    expect(errors.some((error) => error.property === 'ownerId')).toBe(true);
  });
});