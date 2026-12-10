import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SearchFoodsDto } from './dto/search-foods.dto.js';
import { FoodsService } from './foods.service.js';

/** The shared food table: `/api/foods/`. */
@ApiTags('foods')
@ApiBearerAuth()
@Controller('foods')
export class FoodsController {
  constructor(private readonly foods: FoodsService) {}

  @Get()
  search(@Query() query: SearchFoodsDto) {
    return this.foods.search(query.q, query.limit ?? 12);
  }
}
