import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminNotificationRead } from './entities/admin-notification-read.entity';
import { AdminNotification } from './entities/admin-notification.entity';
import { AdminNotificationsService } from './providers/admin-notifications.service';

/** Admin alerts: stored from Day 2, shown from Day 16. */
@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([AdminNotification, AdminNotificationRead]),
  ],
  providers: [AdminNotificationsService],
  exports: [AdminNotificationsService],
})
export class AdminNotificationsModule {}
