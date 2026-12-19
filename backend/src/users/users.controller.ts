import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UserResponseDto } from '../common/dto/user-response.dto.js';
import { ListPhotosQueryDto } from '../photos/dto/list-photos-query.dto.js';
import { type User, UserRole } from './user.entity.js';
import { UpdateMeRequestDto } from './dto/update-me-request.dto.js';
import { UpdateUserStatusRequestDto } from './dto/update-user-status-request.dto.js';
import type { PublicProfileResponse } from './users.service.js';
import { UsersService } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  getMe(@CurrentUser() user: User): UserResponseDto {
    return UserResponseDto.from(user);
  }

  @Put('me')
  @UseGuards(JwtAuthGuard)
  updateMe(
    @CurrentUser() user: User,
    @Body() dto: UpdateMeRequestDto,
  ): Promise<UserResponseDto> {
    return this.usersService.updateMe(dto, user);
  }

  // оголошено після 'me', щоб не перехоплювало GET /api/users/me
  @Get(':username')
  getPublicProfile(
    @Param('username') username: string,
    @Query() query: ListPhotosQueryDto,
  ): Promise<PublicProfileResponse> {
    return this.usersService.getPublicProfile(username, query);
  }

  /** Бан/розбан користувача — лише адміністратор. */
  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.Admin)
  setStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: User,
    @Body() dto: UpdateUserStatusRequestDto,
  ): Promise<UserResponseDto> {
    return this.usersService.setStatus(id, dto.isActive, admin);
  }
}
