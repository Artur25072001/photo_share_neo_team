import { BadRequestException } from '@nestjs/common';
import type { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import {
  TransformationsService,
  TRANSFORMATION_NAMES,
} from './transformations.service.js';

function makeService() {
  const cloudinaryService = { buildUrl: vi.fn() };
  const service = new TransformationsService(
    cloudinaryService as unknown as CloudinaryService,
  );
  return { service, cloudinaryService };
}

describe('TransformationsService', () => {
  it('пропонує щонайменше три трансформації', () => {
    const { service } = makeService();
    expect(service.list()).toEqual(TRANSFORMATION_NAMES);
    expect(TRANSFORMATION_NAMES.length).toBeGreaterThanOrEqual(3);
  });

  it('будує URL для кожної обраної трансформації', () => {
    const { service, cloudinaryService } = makeService();
    cloudinaryService.buildUrl.mockReturnValue('https://res.example.com/abc');

    const expectedTransformations: Record<string, string> = {
      thumb: 'w_200,h_200,c_thumb',
      card: 'w_600,h_450,c_fill,q_auto',
      full: 'w_1200,c_limit,q_auto,f_auto',
    };

    for (const name of TRANSFORMATION_NAMES) {
      expect(service.buildUrl('photo_share/abc', name)).toBe(
        'https://res.example.com/abc',
      );
      expect(cloudinaryService.buildUrl).toHaveBeenCalledWith(
        'photo_share/abc',
        expectedTransformations[name],
      );
    }
  });

  it('невідома трансформація відхиляється (400)', () => {
    const { service } = makeService();
    expect(() => service.buildUrl('photo_share/abc', 'mega')).toThrow(
      BadRequestException,
    );
  });
});
