import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '@/auths/decorators/auth.decorator';
import { AuthType } from '@/auths/enums/auth-type.enum';
import { IdempotencyKey } from '@/common/idempotency/idempotency-key.decorator';
import { PaginationQueryDto } from '@/common/pagination/dtos/pagination-query.dto';
import {
  CoreCheckAlertBodyDto,
  CoreCheckAlertQueryDto,
} from './dtos/core-check-alert.dto';
import { CoreCheckEventQueryDto } from './dtos/core-check-event-query.dto';
import { CreateCoreCheckItemDto } from './dtos/create-core-check-item.dto';
import { CoreCheckService } from './providers/core-check.service';

/**
 * Throwaway routes for the Day 2 checks, registered only when
 * `testToolsOn()`. Day 4 marks it `@AuditSkip()`; delete it once Days 4–8
 * give real routes for these.
 */
@ApiTags('Dev')
@Auth(AuthType.None)
@Controller('dev/core-check')
export class CoreCheckController {
  constructor(private readonly coreCheck: CoreCheckService) {}

  @Get('items')
  @ApiOperation({ summary: 'A small table, paged in SQL (10 a page)' })
  listItems(@Query() query: PaginationQueryDto) {
    return this.coreCheck.listItems(query);
  }

  @Post('items')
  @ApiOperation({ summary: 'An idempotent write' })
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  createItem(
    @IdempotencyKey() key: string,
    @Body() body: CreateCoreCheckItemDto,
  ) {
    return this.coreCheck.createItem(key, body);
  }

  @Post('alert')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'An admin alert in a transaction that commits or rolls back',
  })
  alert(
    @Query() query: CoreCheckAlertQueryDto,
    @Body() body: CoreCheckAlertBodyDto,
  ) {
    return this.coreCheck.alert(query.rollback === 'true', body?.sourceKey);
  }

  @Post('event')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Publishes the test domain event, delivered once or twice',
  })
  event(@Query() query: CoreCheckEventQueryDto) {
    return this.coreCheck.event(query.deliveries ?? 1);
  }

  @Get('event/:eventId')
  @ApiOperation({ summary: 'How many analytics rows the test event left' })
  eventRows(@Param('eventId', ParseUUIDPipe) eventId: string) {
    return this.coreCheck.eventRows(eventId);
  }

  @Get('settings')
  @ApiOperation({ summary: 'The platform settings version in force' })
  settings() {
    return this.coreCheck.settingsInForce();
  }
}
