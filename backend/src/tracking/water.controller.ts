import { Body, Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ClientTimeZone } from '../common/decorators/client-time-zone.decorator.js';
import type { User } from '../users/user.entity.js';
import {
  AddWaterDto,
  WaterHistoryQueryDto,
  WaterQueryDto,
} from './dto/water.dto.js';
import { WaterService } from './water.service.js';

/** Water drunk today: `/api/tracking/water/`. */
@ApiTags('tracking')
@ApiBearerAuth()
@Controller('tracking/water')
export class WaterController {
  constructor(private readonly water: WaterService) {}

  @Get()
  get(
    @CurrentUser() user: User,
    @Query() query: WaterQueryDto,
    @ClientTimeZone() timeZone: string | null,
  ) {
    return this.water.get(user, query.date, timeZone);
  }

  /** One entry per day, oldest first (last 7 days by default, up to 366). */
  @Get('history')
  history(
    @CurrentUser() user: User,
    @Query() query: WaterHistoryQueryDto,
    @ClientTimeZone() timeZone: string | null,
  ) {
    return this.water.history(user, query.from, query.to, timeZone);
  }

  /** `{ amount_ml }`: 250 adds a glass, -250 takes one back. */
  @Post()
  @HttpCode(200)
  add(
    @CurrentUser() user: User,
    @Body() body: AddWaterDto,
    @ClientTimeZone() timeZone: string | null,
  ) {
    return this.water.add(user, body.amount_ml, timeZone);
  }
}
