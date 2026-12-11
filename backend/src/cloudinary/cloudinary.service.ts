import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import {
  CLOUDINARY_FOLDER,
  MAX_UPLOAD_FILE_BYTES,
} from '../common/constants.js';

export interface UploadedImageResult {
  url: string;
  publicId: string;
}

export interface UploadableFile {
  buffer: Buffer;
  mimetype: string;
  size: number;
}

const MAX_UPLOAD_MB = MAX_UPLOAD_FILE_BYTES / (1024 * 1024);

@Injectable()
export class CloudinaryService {
  constructor(configService: ConfigService) {
    cloudinary.config({
      cloud_name: configService.get<string>('CLOUDINARY_CLOUD_NAME'),
      api_key: configService.get<string>('CLOUDINARY_API_KEY'),
      api_secret: configService.get<string>('CLOUDINARY_API_SECRET'),
      secure: true,
    });
  }

  async upload(file: UploadableFile): Promise<UploadedImageResult> {
    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Дозволено завантажувати лише зображення');
    }
    if (file.size > MAX_UPLOAD_FILE_BYTES) {
      throw new BadRequestException(
        `Файл занадто великий, максимум ${MAX_UPLOAD_MB} МБ`,
      );
    }

    return new Promise<UploadedImageResult>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: CLOUDINARY_FOLDER, resource_type: 'image' },
        (error, result) => {
          if (error || !result) {
            reject(
              error instanceof Error
                ? error
                : new Error('Cloudinary upload failed'),
            );
            return;
          }
          resolve({ url: result.secure_url, publicId: result.public_id });
        },
      );
      stream.end(file.buffer);
    });
  }

  async delete(publicId: string): Promise<void> {
    const result = await cloudinary.uploader.destroy(publicId);
    if (result.result !== 'ok' && result.result !== 'not found') {
      throw new Error(`Не вдалося видалити зображення (${result.result})`);
    }
  }

  buildUrl(publicId: string, transformation: string): string {
    return cloudinary.url(publicId, { transformation, secure: true });
  }
}
