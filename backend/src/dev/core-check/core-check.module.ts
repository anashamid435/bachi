import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminNotification } from '@/admin-notifications/entities/admin-notification.entity';
import { AnalyticsEvent } from '@/events/analytics-event.entity';
import { SettingsModule } from '@/settings/settings.module';
import { CoreCheckController } from './core-check.controller';
import { DevCoreCheckItem } from './dev-core-check-item.entity';
import { CoreCheckService } from './providers/core-check.service';

/** Registered by `app.module.ts` only when `testToolsOn()`. */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      DevCoreCheckItem,
      AdminNotification,
      AnalyticsEvent,
    ]),
    SettingsModule,
  ],
  controllers: [CoreCheckController],
  providers: [CoreCheckService],
})
export class CoreCheckModule {}
