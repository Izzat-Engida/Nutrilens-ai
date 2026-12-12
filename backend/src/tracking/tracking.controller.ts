import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ClientTimeZone } from '../common/decorators/client-time-zone.decorator.js';
import type { User } from '../users/user.entity.js';
import {
  CreateWeightEntryDto,
  UpdateWeightEntryDto,
} from './dto/weight-entry.dto.js';
import { TrackingService } from './tracking.service.js';

/** A malformed id is "not found", like any id that isn't yours. */
const EntryId = new ParseIntPipe({ errorHttpStatusCode: HttpStatus.NOT_FOUND });

/** Weigh-ins and weight progress: `/api/tracking/…`. */
@ApiTags('tracking')
@ApiBearerAuth()
@Controller('tracking')
export class TrackingController {
  constructor(private readonly tracking: TrackingService) {}

  @Get('weight')
  list(@CurrentUser() user: User) {
    return this.tracking.list(user.id);
  }

  @Post('weight')
  create(
    @CurrentUser() user: User,
    @Body() body: CreateWeightEntryDto,
    @ClientTimeZone() timeZone: string | null,
  ) {
    return this.tracking.create(user, body, timeZone);
  }

  @Patch('weight/:id')
  update(
    @CurrentUser() user: User,
    @Param('id', EntryId) id: number,
    @Body() body: UpdateWeightEntryDto,
    @ClientTimeZone() timeZone: string | null,
  ) {
    return this.tracking.update(user, id, body, timeZone);
  }

  @Delete('weight/:id')
  @HttpCode(204)
  async remove(
    @CurrentUser() user: User,
    @Param('id', EntryId) id: number,
    @ClientTimeZone() timeZone: string | null,
  ) {
    await this.tracking.remove(user, id, timeZone);
  }

  @Get('progress')
  progress(@CurrentUser() user: User) {
    return this.tracking.progress(user.id);
  }
}
