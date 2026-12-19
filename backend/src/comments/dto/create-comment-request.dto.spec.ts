import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateCommentRequestDto } from './create-comment-request.dto.js';
import { UpdateCommentRequestDto } from './update-comment-request.dto.js';

describe('Comment DTO (валідація тексту)', () => {
  it('приймає непорожній текст і обрізає пробіли по краях', async () => {
    const dto = plainToInstance(CreateCommentRequestDto, {
      text: '  Гарна світлина!  ',
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
    expect(dto.text).toBe('Гарна світлина!');
  });

  it('порожній текст відхиляється (400)', async () => {
    const dto = plainToInstance(CreateCommentRequestDto, { text: '   ' });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('текст довший за 2000 символів відхиляється', async () => {
    const dto = plainToInstance(CreateCommentRequestDto, {
      text: 'x'.repeat(2001),
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('update-модель має ті самі правила', async () => {
    const dto = plainToInstance(UpdateCommentRequestDto, { text: '' });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('зайві поля відхиляються', async () => {
    const dto = plainToInstance(CreateCommentRequestDto, {
      text: 'ok',
      authorId: 'hack',
    });
    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    expect(errors.some((error) => error.property === 'authorId')).toBe(true);
  });
});