import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Photo } from '../photos/photo.entity.js';
import { QrService } from '../qr/qr.service.js';
import { TransformationsService } from '../transformations/transformations.service.js';
import { CreateLinkRequestDto } from './dto/create-link-request.dto.js';
import { TransformedLinkResponseDto } from './dto/transformed-link-response.dto.js';
import { TransformedLink } from './transformed-link.entity.js';

@Injectable()
export class LinksService {
  constructor(
    @InjectRepository(TransformedLink)
    private readonly linksRepository: Repository<TransformedLink>,
    @InjectRepository(Photo)
    private readonly photosRepository: Repository<Photo>,
    private readonly transformationsService: TransformationsService,
    private readonly qrService: QrService,
  ) {}

  /**
   * Створює посилання на трансформоване зображення та QR-код до нього.
   * Невідома трансформація відхиляється TransformationsService (400),
   * неіснуюча світлина — 404.
   */
  async create(
    photoId: string,
    dto: CreateLinkRequestDto,
  ): Promise<TransformedLinkResponseDto> {
    const photo = await this.photosRepository.findOneBy({ id: photoId });
    if (!photo) {
      throw new NotFoundException('Photo not found');
    }

    const url = this.transformationsService.buildUrl(
      photo.publicId,
      dto.transformation,
    );
    // QR-код сканується мобільним пристроєм і відкриває саме це трансформоване зображення
    const qrCode = await this.qrService.toDataUrl(url);

    const link = await this.linksRepository.save(
      this.linksRepository.create({
        transformation: dto.transformation,
        url,
        qrCode,
        photo,
      }),
    );
    return TransformedLinkResponseDto.from(link);
  }

  /** Усі збережені посилання світлини: від нових до старих. */
  async listByPhoto(photoId: string): Promise<TransformedLinkResponseDto[]> {
    const photo = await this.photosRepository.findOneBy({ id: photoId });
    if (!photo) {
      throw new NotFoundException('Photo not found');
    }

    const links = await this.linksRepository.find({
      where: { photo: { id: photo.id } },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    return links.map((link) => TransformedLinkResponseDto.from(link));
  }
}