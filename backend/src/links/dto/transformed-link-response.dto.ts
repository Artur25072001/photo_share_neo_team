import type { TransformedLink } from '../transformed-link.entity.js';

export class TransformedLinkResponseDto {
  id: string;
  transformation: string;
  url: string;
  qrCode: string;
  createdAt: Date;

  static from(link: TransformedLink): TransformedLinkResponseDto {
    return {
      id: link.id,
      transformation: link.transformation,
      url: link.url,
      qrCode: link.qrCode,
      createdAt: link.createdAt,
    };
  }
}