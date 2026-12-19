import { BadRequestException } from '@nestjs/common';
import { makeUser } from '../common/testing/make-user.js';
import { UserRole } from '../users/user.entity.js';
import { PhotosController } from './photos.controller.js';
import type { CreatePhotoRequestDto } from './dto/create-photo-request.dto.js';
import type { ListPhotosQueryDto } from './dto/list-photos-query.dto.js';

const file = { buffer: Buffer.from('image'), mimetype: 'image/png', size: 100 };

function makeController() {
  const photosService = {
    create: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
  const controller = new PhotosController(photosService as never);
  return { controller, photosService };
}

describe('PhotosController', () => {
  it('POST без файлу — 400', async () => {
    const { controller } = makeController();

    await expect(
      controller.create(makeUser(), undefined, {} as CreatePhotoRequestDto),
    ).rejects.toThrow(BadRequestException);
  });

  it('POST передає файл і користувача сервіс', async () => {
    const { controller, photosService } = makeController();
    const user = makeUser();
    const dto: CreatePhotoRequestDto = { description: 'сад', tags: ['літо'] };
    const dtoFile = { ...file };

    await controller.create(user, dtoFile, dto);

    expect(photosService.create).toHaveBeenCalledWith(dto, dtoFile, user);
  });

  it('GET список передає query у сервіс', async () => {
    const { controller, photosService } = makeController();
    const query: ListPhotosQueryDto = { page: 2, limit: 5 };

    await controller.findAll(query);

    expect(photosService.findAll).toHaveBeenCalledWith(
      query,
      undefined,
      undefined,
    );
  });

  it('GET список передає автора для фільтру за автором', async () => {
    const { controller, photosService } = makeController();
    const query: ListPhotosQueryDto = { author: 'lenkadid' };
    const actor = makeUser({ role: UserRole.Moderator });

    await controller.findAll(query, actor);

    expect(photosService.findAll).toHaveBeenCalledWith(query, undefined, actor);
  });

  it('GET :id делегує сервісу', async () => {
    const { controller, photosService } = makeController();

    await controller.findOne('44444444-4444-4444-4444-444444444444');

    expect(photosService.findOne).toHaveBeenCalledWith(
      '44444444-4444-4444-4444-444444444444',
    );
  });

  it('PUT :id передає id, користувача та dto', async () => {
    const { controller, photosService } = makeController();
    const user = makeUser();

    await controller.update('44444444-4444-4444-4444-444444444444', user, {
      description: 'новий',
    });

    expect(photosService.update).toHaveBeenCalledWith(
      '44444444-4444-4444-4444-444444444444',
      { description: 'новий' },
      user,
    );
  });

  it('DELETE :id передає id та користувача', async () => {
    const { controller, photosService } = makeController();
    const user = makeUser();

    await controller.remove('44444444-4444-4444-4444-444444444444', user);

    expect(photosService.remove).toHaveBeenCalledWith(
      '44444444-4444-4444-4444-444444444444',
      user,
    );
  });
});