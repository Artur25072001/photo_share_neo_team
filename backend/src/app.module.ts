import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { PhotosModule } from './photos/photos.module.js';
import { TransformationsModule } from './transformations/transformations.module.js';
import { CommentsModule } from './comments/comments.module.js';
import { RatingsModule } from './ratings/ratings.module.js';
import { CloudinaryModule } from './cloudinary/cloudinary.module.js';

@Module({
  imports: [AuthModule, UsersModule, PhotosModule, TransformationsModule, CommentsModule, RatingsModule, CloudinaryModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
