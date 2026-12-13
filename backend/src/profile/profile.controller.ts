import { Body, Controller, Get, Post, Put } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ClientTimeZone } from '../common/decorators/client-time-zone.decorator.js';
import type { User } from '../users/user.entity.js';
import { CreateProfileDto, UpdateProfileDto } from './dto/profile.dto.js';
import { ProfileService } from './profile.service.js';

/** The signed-in user's onboarding profile: `/api/accounts/profile/`. */
@ApiTags('profile')
@ApiBearerAuth()
@Controller('accounts/profile')
export class ProfileController {
  constructor(private readonly profiles: ProfileService) {}

  @Get()
  get(@CurrentUser() user: User) {
    return this.profiles.get(user.id);
  }

  @Post()
  create(
    @CurrentUser() user: User,
    @Body() body: CreateProfileDto,
    @ClientTimeZone() timeZone: string | null,
  ) {
    return this.profiles.create(user, body, timeZone);
  }

  @Put()
  update(
    @CurrentUser() user: User,
    @Body() body: UpdateProfileDto,
    @ClientTimeZone() timeZone: string | null,
  ) {
    return this.profiles.update(user, body, timeZone);
  }
}
