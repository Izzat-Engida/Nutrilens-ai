import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ClientTimeZone } from '../common/decorators/client-time-zone.decorator.js';
import type { User } from '../users/user.entity.js';
import {
  DailyNutritionQueryDto,
  NutritionHistoryQueryDto,
} from './dto/nutrition-query.dto.js';
import { NutritionService } from './nutrition.service.js';

/** Read-only daily totals: `/api/nutrition/…`. */
@ApiTags('nutrition')
@ApiBearerAuth()
@Controller('nutrition')
export class NutritionController {
  constructor(private readonly nutrition: NutritionService) {}

  @Get('daily')
  daily(
    @CurrentUser() user: User,
    @Query() query: DailyNutritionQueryDto,
    @ClientTimeZone() timeZone: string | null,
  ) {
    return this.nutrition.daily(user, query.date, timeZone);
  }

  /** Same as daily/ (the app calls both). */
  @Get('summary')
  summary(
    @CurrentUser() user: User,
    @Query() query: DailyNutritionQueryDto,
    @ClientTimeZone() timeZone: string | null,
  ) {
    return this.nutrition.daily(user, query.date, timeZone);
  }

  @Get('history')
  history(
    @CurrentUser() user: User,
    @Query() query: NutritionHistoryQueryDto,
    @ClientTimeZone() timeZone: string | null,
  ) {
    return this.nutrition.history(user, query.from, query.to, timeZone);
  }
}
