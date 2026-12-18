import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class CoreCheckEventQueryDto {
  @ApiPropertyOptional({
    description:
      'How many times the same event is queued: 2 delivers it twice.',
    minimum: 1,
    maximum: 2,
    default: 1,
  })
  @IsOptional()
  @IsInt({ message: 'deliveries is 1 or 2.' })
  @Min(1, { message: 'deliveries is 1 or 2.' })
  @Max(2, { message: 'deliveries is 1 or 2.' })
  deliveries?: number = 1;
}
