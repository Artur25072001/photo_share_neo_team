import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { makeUser } from '../common/testing/make-user.js';
import { Photo } from '../photos/photo.entity.js';
import { QueryFailedError } from 'typeorm';
import { Rating } from './rating.entity.js';
import { RatingsService } from './ratings.service.js';

const PHOTO_ID = '44444444-4444-4444-4444-444444444444';
const OWNER_ID = '22222222-2222-2222-2222-222222222222';
const RATER_ID = '33333333-3333-3333-3333-333333333333';

function makePhoto(): Photo {
  return {
    id: PHOTO_ID,
    imageUrl: 'https://res.example.com/photo_share/abc.png',
    publicId: 'photo_share/abc',
    description: 'опис',
    owner: makeUser({ id: OWNER_ID }),
    tags: [],
    createdAt: new Date('2026-12-10T10:00:00.000Z'),
    updatedAt: new Date('2026-12-10T10:00:00.000Z'),
  } as Photo;
}

function makeRating(overrides: Partial<Rating> = {}): Rating {
  return {
    id: '88888888-8888-8888-8888-888888888888',
    value: 5,
    photo: makePhoto(),
    author: makeUser({ id: RATER_ID }),
    createdAt: new Date('2026-12-12T10:00:00.000Z'),
    updatedAt: new Date('2026-12-12T10:00:00.000Z'),
    ...overrides,
  } as Rating;
}

function makeService() {
  const qb = {
    select: vi.fn().mockReturnThis(),
    addSelect: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    getRawOne: vi.fn(),
  };
  qb.getRawOne.mockResolvedValue({ avg: '4.5', count: '3' });

  const manager = {
    findOne: vi.fn(),
    create: vi.fn((_target: unknown, entity: Partial<Rating>) => entity),
    save: vi.fn(),
    delete: vi.fn(),
    update: vi.fn(),
    createQueryBuilder: vi.fn(() => qb),
  };
  const dataSource = {
    transaction: vi.fn(
      async (runInTransaction: (manager: unknown) => Promise<unknown>) =>
        runInTransaction(manager),
    ),
  };
  const ratingsRepository = { find: vi.fn() };
  const photosRepository = { findOneBy: vi.fn() };

  const service = new RatingsService(
    ratingsRepository as never,
    photosRepository as never,
    dataSource as never,
  );
  return { service, manager, qb, ratingsRepository, photosRepository };
}


describe('RatingsService', () => {
  const rater = makeUser({ id: RATER_ID });

  describe('create (POST /api/photos/:id/rating)', () => {
    it('зберігає оцінку та перераховує агрегати фото в одній транзакції', async () => {
      const { service, manager, qb } = makeService();
      manager.findOne
        .mockResolvedValueOnce(makePhoto()) // світлина
        .mockResolvedValueOnce(null); // повторна оцінка відсутня
      manager.save.mockImplementation(async (entity: object) =>
        Object.assign(entity, { id: 'rating-1' }),
      );

      const result = await service.create(PHOTO_ID, { value: 5 }, rater);

      expect(result.value).toBe(5);
      expect(result.author.id).toBe(RATER_ID);
      expect(qb.where).toHaveBeenCalledWith('rating."photoId" = :photoId', {
        photoId: PHOTO_ID,
      });
      expect(manager.save).toHaveBeenCalledTimes(1);
      expect(manager.update).toHaveBeenCalledWith(Photo, PHOTO_ID, {
        ratingAvg: 4.5,
        ratingCount: 3,
      });
    });

    it('неіснуюча світлина — 404', async () => {
      const { service, manager } = makeService();
      manager.findOne.mockResolvedValueOnce(null);

      await expect(
        service.create('00000000-0000-0000-0000-000000000000', { value: 5 }, rater),
      ).rejects.toThrow(NotFoundException);
    });

    it('власну світлину оцінити не можна — 403', async () => {
      const { service, manager } = makeService();
      manager.findOne.mockResolvedValueOnce(makePhoto());

      await expect(
        service.create(PHOTO_ID, { value: 5 }, makeUser({ id: OWNER_ID })),
      ).rejects.toThrow(ForbiddenException);
      expect(manager.save).not.toHaveBeenCalled();
    });

    it('повторна оцінка — 409', async () => {
      const { service, manager } = makeService();
      manager.findOne
        .mockResolvedValueOnce(makePhoto()) // світлина
        .mockResolvedValueOnce(makeRating()); // оцінка вже існує

      await expect(
        service.create(PHOTO_ID, { value: 5 }, rater),
      ).rejects.toThrow(ConflictException);
      expect(manager.save).not.toHaveBeenCalled();
    });

    it('гонка двох оцінок — 409 через унікальний індекс', async () => {
      const { service, manager } = makeService();
      manager.findOne
        .mockResolvedValueOnce(makePhoto())
        .mockResolvedValueOnce(null);
      const driverError = Object.assign(new Error('duplicate key'), {
        code: '23505',
      });
      manager.save.mockRejectedValue(
        new QueryFailedError('INSERT ...', [], driverError),
      );

      await expect(
        service.create(PHOTO_ID, { value: 5 }, rater),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('listByPhoto (GET /api/photos/:id/rating-list)', () => {
    it('повертає оцінки з авторами, від старих до нових', async () => {
      const { service, photosRepository, ratingsRepository } = makeService();
      photosRepository.findOneBy.mockResolvedValue(makePhoto());
      const first = makeRating({ id: 'first' });
      const second = makeRating({ id: 'second' });
      ratingsRepository.find.mockResolvedValue([first, second]);

      const result = await service.listByPhoto(PHOTO_ID);

      expect(ratingsRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { photo: { id: PHOTO_ID } },
          order: { createdAt: 'ASC', id: 'ASC' },
        }),
      );
      expect(result).toHaveLength(2);
      expect(result[0].author.id).toBe(RATER_ID);
    });

    it('неіснуюча світлина — 404', async () => {
      const { service, photosRepository } = makeService();
      photosRepository.findOneBy.mockResolvedValue(null);

      await expect(
        service.listByPhoto('00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove (DELETE /api/ratings/:id)', () => {
    it('видаляє оцінку та перераховує агрегати фото', async () => {
      const { service, manager, qb } = makeService();
      const rating = makeRating();
      manager.findOne.mockResolvedValueOnce(rating);
      qb.getRawOne.mockResolvedValue({ avg: '3', count: '1' });

      await service.remove(rating.id);

      expect(manager.delete).toHaveBeenCalledWith(Rating, rating.id);
      expect(manager.update).toHaveBeenCalledWith(Photo, PHOTO_ID, {
        ratingAvg: 3,
        ratingCount: 1,
      });
    });

    it('неіснуюча оцінка — 404', async () => {
      const { service, manager } = makeService();
      manager.findOne.mockResolvedValueOnce(null);

      await expect(
        service.remove('00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow(NotFoundException);
      expect(manager.delete).not.toHaveBeenCalled();
    });
  });
});
