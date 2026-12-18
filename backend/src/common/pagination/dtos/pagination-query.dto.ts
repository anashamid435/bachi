import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;

/** `?page=&limit=` for every table: page 1 and 10 rows unless asked. */
export class PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Page number, from 1', default: 1 })
  @IsOptional()
  @IsInt({ message: 'Page must be a whole number.' })
  @Min(1, { message: 'Page must be 1 or more.' })
  page?: number = 1;

  @ApiPropertyOptional({
    description: `Rows per page, 1 to ${MAX_PAGE_SIZE}`,
    default: DEFAULT_PAGE_SIZE,
  })
  @IsOptional()
  @IsInt({ message: 'Limit must be a whole number.' })
  @Min(1, { message: 'Limit must be 1 or more.' })
  @Max(MAX_PAGE_SIZE, {
    message: `Limit can be at most ${MAX_PAGE_SIZE}.`,
  })
  limit?: number = DEFAULT_PAGE_SIZE;

  @ApiPropertyOptional({ description: 'Search text' })
  @IsOptional()
  @IsString({ message: 'Search must be text.' })
  @MaxLength(200, { message: 'Search can be at most 200 characters.' })
  search?: string;
}
