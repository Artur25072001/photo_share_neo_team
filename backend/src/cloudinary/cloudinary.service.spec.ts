import { BadRequestException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryService } from './cloudinary.service.js';
import { MAX_UPLOAD_FILE_BYTES } from '../common/constants.js';

vi.mock('cloudinary', () => ({
  v2: {
    config: vi.fn(),
    url: vi.fn(),
    uploader: {
      upload_stream: vi.fn(),
      destroy: vi.fn(),
    },
  },
}));

const buffer = Buffer.from('image-bytes');

function makeService() {
  const configService = {
    get: vi.fn((key: string) => `test-${key}`),
  } as unknown as ConfigService;
  return { service: new CloudinaryService(configService), configService };
}

function makeImageFile(overrides: { mimetype?: string; size?: number } = {}) {
  return {
    buffer,
    mimetype: 'image/png',
    size: 1024,
    ...overrides,
  };
}

describe('CloudinaryService', () => {
  it('upload повертає url та publicId, конфіг читається з оточення', async () => {
    const { service } = makeService();
    vi.mocked(cloudinary.uploader.upload_stream).mockImplementation(
      (_options, callback) => {
        callback(null, {
          secure_url: 'https://res.example.com/photo_share/abc.png',
          public_id: 'photo_share/abc',
        });
        return { end: vi.fn() } as never;
      },
    );

    const result = await service.upload(makeImageFile());

    expect(result).toEqual({
      url: 'https://res.example.com/photo_share/abc.png',
      publicId: 'photo_share/abc',
    });
    expect(cloudinary.config).toHaveBeenCalledWith(
      expect.objectContaining({
        cloud_name: 'test-CLOUDINARY_CLOUD_NAME',
        api_key: 'test-CLOUDINARY_API_KEY',
        api_secret: 'test-CLOUDINARY_API_SECRET',
        secure: true,
      }),
    );
  });

  it('upload відхиляє не-зображення (400), у Cloudinary не йде', async () => {
    const { service } = makeService();
    vi.mocked(cloudinary.uploader.upload_stream).mockClear();

    await expect(
      service.upload(makeImageFile({ mimetype: 'text/plain' })),
    ).rejects.toThrow(BadRequestException);
    expect(cloudinary.uploader.upload_stream).not.toHaveBeenCalled();
  });

  it('upload відхиляє файл більший за 5 МБ (400)', async () => {
    const { service } = makeService();

    await expect(
      service.upload(makeImageFile({ size: MAX_UPLOAD_FILE_BYTES + 1 })),
    ).rejects.toThrow(BadRequestException);
  });

  it('delete видаляє файл за publicId через uploader.destroy', async () => {
    const { service } = makeService();
    vi.mocked(cloudinary.uploader.destroy).mockResolvedValue({
      result: 'ok',
    } as never);

    await expect(service.delete('photo_share/abc')).resolves.toBeUndefined();
    expect(cloudinary.uploader.destroy).toHaveBeenCalledWith('photo_share/abc');
  });

  it('delete не падає, коли файл уже відсутній', async () => {
    const { service } = makeService();
    vi.mocked(cloudinary.uploader.destroy).mockResolvedValue({
      result: 'not found',
    } as never);

    await expect(
      service.delete('photo_share/missing'),
    ).resolves.toBeUndefined();
  });

  it('delete кидає помилку, коли Cloudinary відповів failure', async () => {
    const { service } = makeService();
    vi.mocked(cloudinary.uploader.destroy).mockResolvedValue({
      result: 'error',
    } as never);

    await expect(service.delete('photo_share/abc')).rejects.toThrow(
      'Не вдалося видалити зображення',
    );
  });

  it('buildUrl передає трансформацію в cloudinary.url', () => {
    const { service } = makeService();
    vi.mocked(cloudinary.url).mockReturnValue('https://res.example.com/abc');

    const url = service.buildUrl('photo_share/abc', 'w_200,h_200,c_thumb');

    expect(url).toBe('https://res.example.com/abc');
    expect(cloudinary.url).toHaveBeenCalledWith('photo_share/abc', {
      transformation: 'w_200,h_200,c_thumb',
      secure: true,
    });
  });
});
