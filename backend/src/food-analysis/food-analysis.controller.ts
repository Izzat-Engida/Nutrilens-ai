import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { User } from '../users/user.entity.js';
import { ConfirmFoodAnalysisDto } from './dto/confirm-food-analysis.dto.js';
import { FoodAnalysisService } from './food-analysis.service.js';
import type { UploadedImage } from './image-type.js';

/** A malformed id is "not found", like any id that isn't yours. */
const ScanId = new ParseIntPipe({ errorHttpStatusCode: HttpStatus.NOT_FOUND });

/** Largest photo accepted. Phone photos are usually 1–5 MB. */
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

/** Meal photo scans: `/api/food-analysis/…`. */
@ApiTags('food-analysis')
@ApiBearerAuth()
@Controller('food-analysis')
export class FoodAnalysisController {
  constructor(private readonly analysis: FoodAnalysisService) {}

  /** `multipart/form-data` with the photo in the field `image`. 30 scans a minute per user. */
  @Post('analyze')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: MAX_PHOTO_BYTES, files: 1 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['image'],
      properties: { image: { type: 'string', format: 'binary' } },
    },
  })
  analyze(
    @CurrentUser() user: User,
    @UploadedFile() image: UploadedImage | undefined,
  ) {
    return this.analysis.analyze(user.id, image);
  }

  @Get('history')
  history(@CurrentUser() user: User) {
    return this.analysis.history(user.id);
  }

  @Get('history/:id')
  get(@CurrentUser() user: User, @Param('id', ScanId) id: number) {
    return this.analysis.get(user.id, id);
  }

  @Post(':id/confirm')
  @HttpCode(200)
  confirm(
    @CurrentUser() user: User,
    @Param('id', ScanId) id: number,
    @Body() body: ConfirmFoodAnalysisDto,
  ) {
    return this.analysis.confirm(user.id, id, body);
  }
}
