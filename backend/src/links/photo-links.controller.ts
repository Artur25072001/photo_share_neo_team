import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CreateLinkRequestDto } from './dto/create-link-request.dto.js';
import type { TransformedLinkResponseDto } from './dto/transformed-link-response.dto.js';
import { LinksService } from './links.service.js';

/**
 * Посилання на трансформовані зображення однієї світлини:
 * створення — авторизованим, список — публічний (сторінка світлини відкрита всім).
 */
@Controller('photos/:photoId/links')
export class PhotoLinksController {
  constructor(private readonly linksService: LinksService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  create(
    @Param('photoId', ParseUUIDPipe) photoId: string,
    @Body() dto: CreateLinkRequestDto,
  ): Promise<TransformedLinkResponseDto> {
    return this.linksService.create(photoId, dto);
  }

  @Get()
  list(
    @Param('photoId', ParseUUIDPipe) photoId: string,
  ): Promise<TransformedLinkResponseDto[]> {
    return this.linksService.listByPhoto(photoId);
  }
}