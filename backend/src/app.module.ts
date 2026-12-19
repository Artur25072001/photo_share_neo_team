import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { entities, migrations } from './database/index.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { PhotosModule } from './photos/photos.module.js';
import { TransformationsModule } from './transformations/transformations.module.js';
import { CommentsModule } from './comments/comments.module.js';
import { RatingsModule } from './ratings/ratings.module.js';
import { LinksModule } from './links/links.module.js';
import { QrModule } from './qr/qr.module.js';
import { CloudinaryModule } from './cloudinary/cloudinary.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.getOrThrow<string>('DATABASE_URL'),
        entities,
        migrations,
        synchronize: false,
      }),
    }),
    AuthModule,
    UsersModule,
    PhotosModule,
    TransformationsModule,
    CommentsModule,
    RatingsModule,
    LinksModule,
    QrModule,
    CloudinaryModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
