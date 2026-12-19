import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { makeUser } from '../common/testing/make-user.js';
import { Photo } from '../photos/photo.entity.js';
import { Comment } from './comment.entity.js';
import { CommentsService } from './comments.service.js';

const PHOTO_ID = '44444444-4444-4444-4444-444444444444';
const AUTHOR_ID = '22222222-2222-2222-2222-222222222222';
const STRANGER_ID = '33333333-3333-3333-3333-333333333333';

function makeComment(overrides: Partial<Comment> = {}): Comment {
  return {
    id: '55555555-5555-5555-5555-555555555555',
    text: 'Гарна світлина!',
    photo: { id: PHOTO_ID } as Photo,
    author: makeUser({ id: AUTHOR_ID }),
    createdAt: new Date('2026-12-10T10:00:00.000Z'),
    updatedAt: new Date('2026-12-10T10:00:00.000Z'),
    ...overrides,
  } as Comment;
}

function makeService() {
  const commentsRepository = {
    create: vi.fn((entity: Comment) => entity),
    save: vi.fn(),
    findOne: vi.fn(),
    find: vi.fn(),
    findOneBy: vi.fn(),
    delete: vi.fn(),
  };
  const photosRepository = {
    findOneBy: vi.fn(),
  };
  const service = new CommentsService(
    commentsRepository as never,
    photosRepository as never,
  );
  return { service, commentsRepository, photosRepository };
}

describe('CommentsService', () => {
  describe('create (POST /api/photos/:photoId/comments)', () => {
    it('додає коментар авторизованого користувача до світлини', async () => {
      const { service, commentsRepository, photosRepository } = makeService();
      photosRepository.findOneBy.mockResolvedValue({ id: PHOTO_ID });
      commentsRepository.save.mockImplementation(async (comment: Comment) =>
        Object.assign(comment, { id: 'comment-id' }),
      );

      const author = makeUser({ id: AUTHOR_ID });
      const result = await service.create(PHOTO_ID, { text: 'Гарна!' }, author);

      expect(result.author.id).toBe(AUTHOR_ID);
      expect(result.photoId).toBe(PHOTO_ID);
      expect(result.text).toBe('Гарна!');
    });

    it('неіснуюча світлина — 404', async () => {
      const { service, photosRepository } = makeService();
      photosRepository.findOneBy.mockResolvedValue(null);

      await expect(
        service.create(PHOTO_ID, { text: 'Коментар' }, makeUser({ id: AUTHOR_ID })),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('listByPhoto (GET /api/photos/:photoId/comments)', () => {
    it('повертає коментарі світлини від старих до нових', async () => {
      const { service, commentsRepository, photosRepository } = makeService();
      photosRepository.findOneBy.mockResolvedValue({ id: PHOTO_ID });
      const oldComment = makeComment({ id: 'old' });
      const newComment = makeComment({ id: 'new' });
      commentsRepository.find.mockResolvedValue([oldComment, newComment]);

      const result = await service.listByPhoto(PHOTO_ID);

      expect(commentsRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({ order: { createdAt: 'ASC', id: 'ASC' } }),
      );
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('old');
    });

    it('неіснуюча світлина — 404', async () => {
      const { service, photosRepository } = makeService();
      photosRepository.findOneBy.mockResolvedValue(null);

      await expect(service.listByPhoto(PHOTO_ID)).rejects.toThrow(NotFoundException);
    });
  });

  // __CHUNK2__

  describe('update (PUT /api/comments/:id)', () => {
    it('автор редагує свій коментар, updated_at не старішає', async () => {
      const { service, commentsRepository } = makeService();
      const comment = makeComment();
      commentsRepository.findOne.mockResolvedValue(comment);
      commentsRepository.save.mockImplementation(async (entity: Comment) =>
        Object.assign(entity, { updatedAt: new Date('2026-12-11T09:00:00.000Z') }),
      );

      const result = await service.update(
        comment.id,
        { text: 'Оновлений текст' },
        makeUser({ id: AUTHOR_ID }),
      );

      expect(result.text).toBe('Оновлений текст');
      expect(result.updatedAt.getTime()).toBeGreaterThan(result.createdAt.getTime());
    });

    it('чужий коментар редагувати не можна (403)', async () => {
      const { service, commentsRepository } = makeService();
      commentsRepository.findOne.mockResolvedValue(makeComment());

      await expect(
        service.update(
          '55555555-5555-5555-5555-555555555555',
          { text: 'hack' },
          makeUser({ id: STRANGER_ID }),
        ),
      ).rejects.toThrow(ForbiddenException);
      expect(commentsRepository.save).not.toHaveBeenCalled();
    });

    it('навіть адмін не може редагувати чужий коментар (403)', async () => {
      const { service, commentsRepository } = makeService();
      commentsRepository.findOne.mockResolvedValue(makeComment());

      await expect(
        service.update(
          '55555555-5555-5555-5555-555555555555',
          { text: 'admin edit' },
          makeUser({ id: STRANGER_ID, role: 'admin' as const }),
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('неіснуючий коментар — 404', async () => {
      const { service, commentsRepository } = makeService();
      commentsRepository.findOne.mockResolvedValue(null);

      await expect(
        service.update('55555555-5555-5555-5555-555555555555', { text: 'x' }, makeUser()),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove (DELETE /api/comments/:id)', () => {
    it('видаляє коментар (роль перевіряє RolesGuard на маршруті)', async () => {
      const { service, commentsRepository } = makeService();
      commentsRepository.findOneBy.mockResolvedValue(makeComment());
      commentsRepository.delete.mockResolvedValue(undefined);

      await service.remove('55555555-5555-5555-5555-555555555555');

      expect(commentsRepository.delete).toHaveBeenCalledWith(
        '55555555-5555-5555-5555-555555555555',
      );
    });

    it('неіснуючий коментар — 404', async () => {
      const { service, commentsRepository } = makeService();
      commentsRepository.findOneBy.mockResolvedValue(null);

      await expect(
        service.remove('55555555-5555-5555-5555-555555555555'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});