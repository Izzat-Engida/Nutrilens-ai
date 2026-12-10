import {
  Body,
  Controller,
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
import { Throttle } from '@nestjs/throttler';
import { ClientTimeZone } from '../common/decorators/client-time-zone.decorator.js';
import type { User } from '../users/user.entity.js';
import { MarkReadDto } from './dto/mark-read.dto.js';
import { RecommendationsService } from './recommendations.service.js';

const TipId = new ParseIntPipe({ errorHttpStatusCode: HttpStatus.NOT_FOUND });

/** Tips: `/api/recommendations/…`. */
@ApiTags('recommendations')
@ApiBearerAuth()
@Controller('recommendations')
export class RecommendationsController {
  constructor(private readonly recommendations: RecommendationsService) {}

  @Get()
  list(@CurrentUser() user: User) {
    return this.recommendations.list(user.id);
  }

  @Post('generate')
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  generate(
    @CurrentUser() user: User,
    @ClientTimeZone() timeZone: string | null,
  ) {
    return this.recommendations.generate(user, timeZone);
  }

  @Patch(':id/read')
  markRead(
    @CurrentUser() user: User,
    @Param('id', TipId) id: number,
    @Body() body: MarkReadDto,
  ) {
    return this.recommendations.markRead(user.id, id, body.is_read ?? true);
  }
}
