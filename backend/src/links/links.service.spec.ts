import { BadRequestException, NotFoundException } from '@nestjs/common';
import { makeUser } from '../common/testing/make-user.js';
import type { Photo } from '../photos/photo.entity.js';
import { LinksService } from './links.service.js';
import type { TransformedLink } from './transformed-link.entity.js';

const PHOTO_ID = '44444444-4444-4444-4444-444444444444';

function makePhoto(): Photo {
  return {
    id: PHOTO_ID,
    imageUrl: 'https://res.example.com/photo_share/abc.png',
    publicId: 'photo_share/abc',
    description: 'опис',
    owner: makeUser(),
    tags: [],
    createdAt: new Date('2026-12-10T10:00:00.000Z'),
    updatedAt: new Date('2026-12-10T10:00:00.000Z'),
  } as Photo;
}

function makeLink(overrides: Partial<TransformedLink> = {}): TransformedLink {
  return {
    id: '99999999-9999-9999-9999-999999999999',
    transformation: 'thumb',
    url: 'https://res.example.com/thumb/photo_share/abc',
    qrCode: 'data:image/png;base64,abc',
    photo: makePhoto(),
    createdAt: new Date('2026-12-12T10:00:00.000Z'),
    ...overrides,
  } as TransformedLink;
}

function makeService() {
  const linksRepository = {
    create: vi.fn((entity: Partial<TransformedLink>) => entity),
    save: vi.fn(),
    find: vi.fn(),
  };
  const photosRepository = { findOneBy: vi.fn() };
  const transformationsService = { buildUrl: vi.fn() };
  const qrService = { toDataUrl: vi.fn() };
  const service = new LinksService(
    linksRepository as never,
    photosRepository as never,
    transformationsService as never,
    qrService as never,
  );
  return { service, linksRepository, photosRepository, transformationsService, qrService };
}

describe('LinksService', () => {
  describe('create (POST /api/photos/:id/links)', () => {
    it('зберігає URL трансформації та QR-код і повертає посилання', async () => {
      const { service, linksRepository, photosRepository, transformationsService, qrService } =
        makeService();
      const photo = makePhoto();
      photosRepository.findOneBy.mockResolvedValue(photo);
      transformationsService.buildUrl.mockReturnValue(
        'https://res.example.com/thumb/photo_share/abc',
      );
      qrService.toDataUrl.mockResolvedValue('data:image/png;base64,xyz');
      linksRepository.save.mockImplementation(async (entity: TransformedLink) =>
        Object.assign(entity, {
          id: 'link-1',
          createdAt: new Date('2026-12-12T10:00:00.000Z'),
        }),
      );

      const result = await service.create(PHOTO_ID, { transformation: 'thumb' });

      expect(transformationsService.buildUrl).toHaveBeenCalledWith(
        photo.publicId,
        'thumb',
      );
      expect(qrService.toDataUrl).toHaveBeenCalledWith(
        'https://res.example.com/thumb/photo_share/abc',
      );
      expect(linksRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          transformation: 'thumb',
          url: 'https://res.example.com/thumb/photo_share/abc',
          qrCode: 'data:image/png;base64,xyz',
          photo,
        }),
      );
      expect(result.url).toBe('https://res.example.com/thumb/photo_share/abc');
      expect(result.qrCode).toBe('data:image/png;base64,xyz');
    });

    it('невідома трансформація — 400, у базі нічого не зберігається', async () => {
      const { service, linksRepository, photosRepository, transformationsService, qrService } =
        makeService();
      photosRepository.findOneBy.mockResolvedValue(makePhoto());
      transformationsService.buildUrl.mockImplementation(() => {
        throw new BadRequestException('Невідома трансформація');
      });

      await expect(
        service.create(PHOTO_ID, { transformation: 'mega' } as never),
      ).rejects.toThrow(BadRequestException);
      expect(qrService.toDataUrl).not.toHaveBeenCalled();
      expect(linksRepository.save).not.toHaveBeenCalled();
    });

    it('неіснуюча світлина — 404', async () => {
      const { service, photosRepository } = makeService();
      photosRepository.findOneBy.mockResolvedValue(null);

      await expect(
        service.create('00000000-0000-0000-0000-000000000000', {
          transformation: 'thumb',
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('listByPhoto (GET /api/photos/:id/links)', () => {
    it('повертає всі посилання світлини від нових до старих', async () => {
      const { service, linksRepository, photosRepository } = makeService();
      photosRepository.findOneBy.mockResolvedValue(makePhoto());
      const oldLink = makeLink({
        id: 'old',
        createdAt: new Date('2026-12-11T10:00:00.000Z'),
      });
      const newLink = makeLink({
        id: 'new',
        createdAt: new Date('2026-12-12T10:00:00.000Z'),
      });
      linksRepository.find.mockResolvedValue([newLink, oldLink]);

      const result = await service.listByPhoto(PHOTO_ID);

      expect(linksRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { photo: { id: PHOTO_ID } },
          order: { createdAt: 'DESC', id: 'DESC' },
        }),
      );
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('new');
      expect(result[1].id).toBe('old');
      expect(result[0]).not.toHaveProperty('photo');
    });

    it('неіснуюча світлина — 404', async () => {
      const { service, photosRepository } = makeService();
      photosRepository.findOneBy.mockResolvedValue(null);

      await expect(
        service.listByPhoto('00000000-0000-0000-0000-000000000000'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});