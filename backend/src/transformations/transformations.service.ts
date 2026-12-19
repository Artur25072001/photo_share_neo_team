import { BadRequestException, Injectable } from '@nestjs/common';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';

export const TRANSFORMATION_NAMES = ['thumb', 'card', 'full'] as const;

export type TransformationName = (typeof TRANSFORMATION_NAMES)[number];

const TRANSFORMATIONS: Record<TransformationName, string> = {
  thumb: 'w_200,h_200,c_thumb',
  card: 'w_600,h_450,c_fill,q_auto',
  full: 'w_1200,c_limit,q_auto,f_auto',
};

@Injectable()
export class TransformationsService {
  constructor(private readonly cloudinaryService: CloudinaryService) {}

  list(): readonly TransformationName[] {
    return TRANSFORMATION_NAMES;
  }

  buildUrl(publicId: string, transformation: string): string {
    const name = TRANSFORMATION_NAMES.find((item) => item === transformation);
    if (!name) {
      throw new BadRequestException(
        `Невідома трансформація '${transformation}'. Доступні: ${TRANSFORMATION_NAMES.join(', ')}`,
      );
    }
    return this.cloudinaryService.buildUrl(publicId, TRANSFORMATIONS[name]);
  }
}
