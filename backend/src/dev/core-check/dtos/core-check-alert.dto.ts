import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class CoreCheckAlertQueryDto {
  @ApiPropertyOptional({ enum: ['true', 'false'], default: 'false' })
  @IsOptional()
  @IsIn(['true', 'false'], { message: 'rollback is true or false.' })
  rollback?: 'true' | 'false';
}

export class CoreCheckAlertBodyDto {
  @ApiPropertyOptional({
    description:
      'Send the same one twice to see it stored once. A new one is made when left out.',
    example: 'dev-core-check:same-key',
  })
  @IsOptional()
  @IsString({ message: 'sourceKey is text.' })
  @MaxLength(200, { message: 'sourceKey can be at most 200 characters.' })
  @Matches(/^\S+$/, { message: 'sourceKey has no spaces.' })
  sourceKey?: string;
}
