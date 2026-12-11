import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { makeUser } from '../common/testing/make-user.js';
import { UserRole } from '../users/user.entity.js';
import { Tag } from './tag.entity.js';
import { Photo } from './photo.entity.js';
import { PhotosService } from './photos.service.js';

const OWNER_ID = '22222222-2222-2222-2222-222222222222';
const STRANGER_ID = '33333333-3333-3333-3333-333333333333';

function makeTag(id: string, name: string): Tag {
  return { id, name, photos: [], createdAt: new Date() } as Tag;
}

function makePhoto(overrides: Partial<Photo> = {}): Photo {
  return {
    id: '44444444-4444-4444-4444-444444444444',
    imageUrl: 'https://res.example.com/photo_share/abc.png',
    publicId: 'photo_share/abc',
    description: 'опис',
    owner: makeUser({ id: OWNER_ID }),
    tags: [makeTag('55555555-5555-5555-5555-555555555555', 'літо')],
    createdAt: new Date('2026-12-10T10:00:00.000Z'),
    updatedAt: new Date('2026-12-10T10:00:00.000Z'),
    ...overrides,
  } as Photo;
}

const TRANSFORMATION_NAMES = ['thumb', 'card', 'full'] as const;

function makeService() {
  const photosRepository = {
    create: vi.fn((entity: Photo) => entity),
    save: vi.fn(),
    findOne: vi.fn(),
    findAndCount: vi.fn(),
    delete: vi.fn(),
  };
  const tagsRepository = {
    findBy: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn((entity: { name: string }) => entity),
    save: vi.fn(),
  };
  const cloudinaryService = {
    upload: vi.fn(),
    delete: vi.fn(),
  };
  const transformationsService = {
    list: vi.fn(() => TRANSFORMATION_NAMES),
    buildUrl: vi.fn(
      (publicId: string, transformation: string) =>
        `https://res.example.com/${transformation}/${publicId}`,
    ),
  };
  const service = new PhotosService(
    photosRepository as never,
    tagsRepository as never,
    cloudinaryService as never,
    transformationsService as never,
  );
  return {
    service,
    photosRepository,
    tagsRepository,
    cloudinaryService,
  };
}

const imageFile = {
  buffer: Buffer.from('image-bytes'),
  mimetype: 'image/png',
  size: 1024,
};

describe('PhotosService', () => {
  describe('create (POST /api/photos)', () => {
    it('завантажує файл у Cloudinary і зберігає запис з тегами', async () => {
      const { service, photosRepository, tagsRepository, cloudinaryService } =
        makeService();
      const existingTag = makeTag('55555555-5555-5555-5555-555555555555', 'літо');
      tagsRepository.findBy.mockResolvedValue([existingTag]);
      tagsRepository.save.mockResolvedValue(
        makeTag('66666666-6666-6666-6666-666666666666', 'море'),
      );
      cloudinaryService.upload.mockResolvedValue({
        url: 'https://res.example.com/photo_share/new.png',
        publicId: 'photo_share/new',
      });
      photosRepository.save.mockImplementation(async (photo: Photo) =>
        Object.assign(photo, { id: 'photo-new-id' }),
      );
      photosRepository.findOne.mockResolvedValue(makePhoto({ id: 'photo-new-id' }));

      const result = await service.create(
        { description: 'Мій сад', tags: ['літо', 'море'] },
        imageFile,
        makeUser({ id: OWNER_ID }),
      );

      expect(cloudinaryService.upload).toHaveBeenCalledWith(imageFile);
      expect(tagsRepository.save).toHaveBeenCalledTimes(1);
      expect(result.urls).toEqual({
        thumb: 'https://res.example.com/thumb/photo_share/abc',
        card: 'https://res.example.com/card/photo_share/abc',
        full: 'https://res.example.com/full/photo_share/abc',
      });
      expect(result.author.id).toBe(OWNER_ID);
      expect(result.description).toBe('опис');
    });

    it('порожній опис зберігається як null', async () => {
      const { service, photosRepository, tagsRepository, cloudinaryService } =
        makeService();
      tagsRepository.findBy.mockResolvedValue([]);
      cloudinaryService.upload.mockResolvedValue({
        url: 'https://res.example.com/photo_share/new2.png',
        publicId: 'photo_share/new2',
      });
      photosRepository.save.mockImplementation(async (photo: Photo) =>
        Object.assign(photo, { id: 'p2' }),
      );
      photosRepository.findOne.mockResolvedValue(makePhoto({ id: 'p2' }));

      await service.create({ description: '' }, imageFile, makeUser({ id: OWNER_ID }));

      expect(photosRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ description: null }),
      );
    });

    it('більше 5 тегів — 400, файл у Cloudinary не завантажується', async () => {
      const { service, cloudinaryService } = makeService();

      await expect(
        service.create(
          { tags: ['a', 'b', 'c', 'd', 'e', 'f'] },
          imageFile,
          makeUser({ id: OWNER_ID }),
        ),
      ).rejects.toThrow(BadRequestException);
      expect(cloudinaryService.upload).not.toHaveBeenCalled();
    });

    it('якщо запис у базі не вдався, файл видаляється з Cloudinary', async () => {
      const { service, photosRepository, tagsRepository, cloudinaryService } =
        makeService();
      cloudinaryService.upload.mockResolvedValue({
        url: 'https://res.example.com/photo_share/x.png',
        publicId: 'photo_share/x',
      });
      tagsRepository.findBy.mockResolvedValue([]);
      cloudinaryService.delete.mockResolvedValue(undefined);
      photosRepository.save.mockRejectedValue(new Error('db down'));

      await expect(
        service.create({}, imageFile, makeUser({ id: OWNER_ID })),
      ).rejects.toThrow('db down');
      expect(cloudinaryService.delete).toHaveBeenCalledWith('photo_share/x');
    });

    it('існуючий тег перевикористовується, новий створюється', async () => {
      const { service, photosRepository, tagsRepository, cloudinaryService } =
        makeService();
      const existing = makeTag('55555555-5555-5555-5555-555555555555', 'літо');
      tagsRepository.findBy.mockResolvedValue([existing]);
      tagsRepository.save.mockResolvedValue(
        makeTag('77777777-7777-7777-7777-777777777777', 'осінь'),
      );
      cloudinaryService.upload.mockResolvedValue({
        url: 'https://res.example.com/photo_share/y.png',
        publicId: 'photo_share/y',
      });
      photosRepository.save.mockImplementation(async (photo: Photo) =>
        Object.assign(photo, { id: 'p3' }),
      );
      photosRepository.findOne.mockResolvedValue(makePhoto({ id: 'p3' }));

      await service.create(
        { tags: ['літо', 'осінь'] },
        imageFile,
        makeUser({ id: OWNER_ID }),
      );

      expect(tagsRepository.save).toHaveBeenCalledTimes(1);
      expect(
        (photosRepository.save.mock.calls[0][0] as Photo).tags.map((tag) => tag.name),
      ).toEqual(expect.arrayContaining(['літо', 'осінь']));
    });
  });

  describe('findAll (GET /api/photos)', () => {
    it('сортує від нових до старих, повертає метадані пагінації', async () => {
      const { service, photosRepository } = makeService();
      const photoOld = makePhoto({ id: 'old' });
      const photoNew = makePhoto({ id: 'new' });
      photosRepository.findAndCount.mockResolvedValue([[photoNew, photoOld], 11]);

      const result = await service.findAll({ page: 2, limit: 5 });

      expect(photosRepository.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({
          order: { createdAt: 'DESC' },
          take: 5,
          skip: 5,
        }),
      );
      expect(result.items).toHaveLength(2);
      expect(result.meta).toEqual({ page: 2, limit: 5, total: 11, totalPages: 3 });
    });

    it('за замовчуванням — перша сторінка по 20 світлин', async () => {
      const { service, photosRepository } = makeService();
      photosRepository.findAndCount.mockResolvedValue([[], 0]);

      const result = await service.findAll({});

      expect(photosRepository.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ take: 20, skip: 0 }),
      );
      expect(result.meta.totalPages).toBe(0);
    });

    it('фільтрує за власником для галереї профілю', async () => {
      const { service, photosRepository } = makeService();
      photosRepository.findAndCount.mockResolvedValue([[], 0]);

      await service.findAll({}, OWNER_ID);

      expect(photosRepository.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({ where: { owner: { id: OWNER_ID } } }),
      );
    });
  });

  describe('findOne (GET /api/photos/:id)', () => {
    it('повертає світлину з тегами та автором', async () => {
      const { service, photosRepository } = makeService();
      const photo = makePhoto();
      photosRepository.findOne.mockResolvedValue(photo);

      const result = await service.findOne(photo.id);

      expect(result.tags).toEqual([{ id: photo.tags[0].id, name: photo.tags[0].name }]);
      expect(result.author.username).toBe(photo.owner.username);
    });

    it('неіснуюча світлина — 404', async () => {
      const { service, photosRepository } = makeService();
      photosRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne('00000000-0000-0000-0000-000000000000')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update / remove (PUT і DELETE /api/photos/:id)', () => {
    it('власник змінює опис, порожній рядок очищає опис', async () => {
      const { service, photosRepository } = makeService();
      const photo = makePhoto();
      photosRepository.findOne.mockResolvedValue(photo);
      photosRepository.save.mockResolvedValue(photo);

      await service.update(photo.id, { description: '  ' }, makeUser({ id: OWNER_ID }));

      expect(photo.description).toBeNull();
    });

    it('чужий користувач отримує 403 при спробі редагувати', async () => {
      const { service, photosRepository } = makeService();
      photosRepository.findOne.mockResolvedValue(makePhoto());

      await expect(
        service.update(
          '44444444-4444-4444-4444-444444444444',
          { description: 'hack' },
          makeUser({ id: STRANGER_ID }),
        ),
      ).rejects.toThrow(ForbiddenException);
      expect(photosRepository.save).not.toHaveBeenCalled();
    });

    it('адміністратор може редагувати будь-яку світлину', async () => {
      const { service, photosRepository } = makeService();
      const photo = makePhoto();
      photosRepository.findOne.mockResolvedValue(photo);
      photosRepository.save.mockResolvedValue(photo);

      await service.update(
        photo.id,
        { description: 'змінено адміном' },
        makeUser({ id: STRANGER_ID, role: UserRole.Admin }),
      );

      expect(photo.description).toBe('змінено адміном');
    });

    it('неіснуюча світлина — 404 при редагуванні', async () => {
      const { service, photosRepository } = makeService();
      photosRepository.findOne.mockResolvedValue(null);

      await expect(
        service.update(
          '00000000-0000-0000-0000-000000000000',
          { description: 'x' },
          makeUser(),
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('власник видаляє свою світлину і файл із Cloudinary', async () => {
      const { service, photosRepository, cloudinaryService } = makeService();
      const photo = makePhoto();
      photosRepository.findOne.mockResolvedValue(photo);
      photosRepository.delete.mockResolvedValue(undefined);
      cloudinaryService.delete.mockResolvedValue(undefined);

      await service.remove(photo.id, makeUser({ id: OWNER_ID }));

      expect(photosRepository.delete).toHaveBeenCalledWith(photo.id);
      expect(cloudinaryService.delete).toHaveBeenCalledWith(photo.publicId);
    });

    it('чужий користувач не може видалити (403)', async () => {
      const { service, photosRepository } = makeService();
      photosRepository.findOne.mockResolvedValue(makePhoto());

      await expect(
        service.remove('44444444-4444-4444-4444-444444444444', makeUser({ id: STRANGER_ID })),
      ).rejects.toThrow(ForbiddenException);
      expect(photosRepository.delete).not.toHaveBeenCalled();
    });

    it('адміністратор може видалити будь-яку світлину', async () => {
      const { service, photosRepository } = makeService();
      const photo = makePhoto();
      photosRepository.findOne.mockResolvedValue(photo);
      photosRepository.delete.mockResolvedValue(undefined);

      await service.remove(
        photo.id,
        makeUser({ id: STRANGER_ID, role: UserRole.Admin }),
      );

      expect(photosRepository.delete).toHaveBeenCalledWith(photo.id);
    });
  });
});