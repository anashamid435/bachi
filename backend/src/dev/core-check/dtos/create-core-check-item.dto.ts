import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateCoreCheckItemDto {
  @ApiProperty({ example: 'First item', maxLength: 100 })
  @IsString({ message: 'Enter a label.' })
  @IsNotEmpty({ message: 'Enter a label.' })
  @MaxLength(100, { message: 'A label can be at most 100 characters.' })
  label: string;
}
