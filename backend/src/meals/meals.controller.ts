import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ClientTimeZone } from '../common/decorators/client-time-zone.decorator.js';
import type { User } from '../users/user.entity.js';
import { CreateMealDto, MealsQueryDto, UpdateMealDto } from './dto/meal.dto.js';
import { MealsService } from './meals.service.js';

/** A malformed id (`/api/meals/abc/`) is "not found", like any id that isn't yours. */
const MealId = new ParseIntPipe({ errorHttpStatusCode: HttpStatus.NOT_FOUND });

@ApiTags('meals')
@ApiBearerAuth()
@Controller('meals')
export class MealsController {
  constructor(private readonly meals: MealsService) {}

  @Get()
  list(@CurrentUser() user: User, @Query() query: MealsQueryDto) {
    return this.meals.list(user.id, query);
  }

  @Post()
  create(
    @CurrentUser() user: User,
    @Body() body: CreateMealDto,
    @ClientTimeZone() timeZone: string | null,
  ) {
    return this.meals.create(user, body, timeZone);
  }

  @Get(':id')
  get(@CurrentUser() user: User, @Param('id', MealId) id: number) {
    return this.meals.get(user.id, id);
  }

  @Put(':id')
  update(
    @CurrentUser() user: User,
    @Param('id', MealId) id: number,
    @Body() body: UpdateMealDto,
    @ClientTimeZone() timeZone: string | null,
  ) {
    return this.meals.update(user, id, body, timeZone);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@CurrentUser() user: User, @Param('id', MealId) id: number) {
    await this.meals.remove(user.id, id);
  }
}
