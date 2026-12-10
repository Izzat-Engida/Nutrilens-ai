import { IsBoolean, ValidateIf } from 'class-validator';

/** `PATCH /api/recommendations/:id/read/`; marks read when left out. */
export class MarkReadDto {
  @IsBoolean({ message: 'is_read must be true or false.' })
  @ValidateIf((_, value) => value !== undefined)
  is_read?: boolean;
}
