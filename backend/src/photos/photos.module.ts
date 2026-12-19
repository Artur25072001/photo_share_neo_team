import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TransformationsModule } from '../transformations/transformations.module.js';
import { User } from '../users/user.entity.js';
import { Photo } from './photo.entity.js';
import { Tag } from './tag.entity.js';
import { PhotosController } from './photos.controller.js';
import { PhotosService } from './photos.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Photo, Tag, User]), TransformationsModule],
  controllers: [PhotosController],
  providers: [PhotosService],
  exports: [PhotosService],
})
export class PhotosModule {}
