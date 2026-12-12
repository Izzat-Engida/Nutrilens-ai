import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { User } from '../users/user.entity.js';
import {
  AnalyzeFoodDto,
  ReanalyzeFoodDto,
  ScanBarcodeDto,
} from './dto/analyze-food.dto.js';
import { ConfirmFoodAnalysisDto } from './dto/confirm-food-analysis.dto.js';
import { FoodAnalysisService } from './food-analysis.service.js';
import type { UploadedImage } from './image-type.js';

/** A malformed id is "not found", like any id that isn't yours. */
const ScanId = new ParseIntPipe({ errorHttpStatusCode: HttpStatus.NOT_FOUND });

/** Largest photo accepted. Phone photos are usually 1–5 MB. */
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

/** A user's scans per minute (analyze + reanalyze each), so one user can't use up the AI quota. */
const SCANS_PER_MINUTE = { default: { limit: 10, ttl: 60_000 } };

/** Meal scans, from a photo and/or a description: `/api/food-analysis/…`. */
@ApiTags('food-analysis')
@ApiBearerAuth()
@Controller('food-analysis')
export class FoodAnalysisController {
  constructor(private readonly analysis: FoodAnalysisService) {}

  /**
   * `multipart/form-data` with the photo in the field `image` and/or text in
   * `description` (JSON `{ description }` also works for text only).
   */
  @Post('analyze')
  @Throttle(SCANS_PER_MINUTE)
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: MAX_PHOTO_BYTES, files: 1 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        image: { type: 'string', format: 'binary' },
        description: { type: 'string', maxLength: 500 },
      },
    },
  })
  analyze(
    @CurrentUser() user: User,
    @UploadedFile() image: UploadedImage | undefined,
    @Body() body: AnalyzeFoodDto,
  ) {
    return this.analysis.analyze(user.id, image, body.description);
  }

  /** A packaged product by its barcode, as a scan with one item to check and save. */
  @Post('barcode')
  @Throttle(SCANS_PER_MINUTE)
  scanBarcode(@CurrentUser() user: User, @Body() body: ScanBarcodeDto) {
    return this.analysis.scanBarcode(user.id, body.barcode);
  }

  /** Same scan, analysed again with the user's hint (and the same photo, if any). */
  @Post(':id/reanalyze')
  @HttpCode(200)
  @Throttle(SCANS_PER_MINUTE)
  reanalyze(
    @CurrentUser() user: User,
    @Param('id', ScanId) id: number,
    @Body() body: ReanalyzeFoodDto,
  ) {
    return this.analysis.reanalyze(user.id, id, body.description);
  }

  @Get('history')
  history(@CurrentUser() user: User) {
    return this.analysis.history(user.id);
  }

  @Get('history/:id')
  get(@CurrentUser() user: User, @Param('id', ScanId) id: number) {
    return this.analysis.get(user.id, id);
  }

  /** The scan's photo (only the owner's), for the app's scan history. */
  @Get(':id/image')
  async image(@CurrentUser() user: User, @Param('id', ScanId) id: number) {
    const { bytes, mimeType } = await this.analysis.image(user.id, id);
    return new StreamableFile(bytes, {
      type: mimeType,
      disposition: 'inline',
    });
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
