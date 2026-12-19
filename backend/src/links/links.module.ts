import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Photo } from '../photos/photo.entity.js';
import { QrModule } from '../qr/qr.module.js';
import { TransformationsModule } from '../transformations/transformations.module.js';
import { TransformedLink } from './transformed-link.entity.js';
import { LinksService } from './links.service.js';
import { PhotoLinksController } from './photo-links.controller.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([TransformedLink, Photo]),
    TransformationsModule,
    QrModule,
  ],
  controllers: [PhotoLinksController],
  providers: [LinksService],
})
export class LinksModule {}