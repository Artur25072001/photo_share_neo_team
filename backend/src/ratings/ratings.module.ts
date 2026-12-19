import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Photo } from '../photos/photo.entity.js';
import { Rating } from './rating.entity.js';
import { PhotoRatingsController } from './photo-ratings.controller.js';
import { RatingsController } from './ratings.controller.js';
import { RatingsService } from './ratings.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Rating, Photo])],
  controllers: [PhotoRatingsController, RatingsController],
  providers: [RatingsService],
})
export class RatingsModule {}
