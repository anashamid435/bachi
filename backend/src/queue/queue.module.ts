import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { QueueConfig } from '@/config/queue.config';
import type { RedisConfig } from '@/config/redis.config';
import { redisOptionsFromUrl } from '@/redis/redis-connection';
import { DEFAULT_QUEUE, DOMAIN_EVENTS_QUEUE } from './queue.constants';
import { QueueService } from './queue.service';

/**
 * BullMQ on its own Redis connection. Queues can be written from any role;
 * a job processor is registered only where `runsJobs()` is true (every role
 * but `api`), in the module that owns it.
 */
@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        prefix: configService.get<QueueConfig>('queue')?.prefix ?? 'bull',
        connection: {
          ...redisOptionsFromUrl(
            configService.get<RedisConfig>('redis')?.url ??
              'redis://localhost:6379',
          ),
          // BullMQ requires this to be null for its blocking connections.
          maxRetriesPerRequest: null,
        },
      }),
    }),
    BullModule.registerQueue(
      { name: DEFAULT_QUEUE },
      { name: DOMAIN_EVENTS_QUEUE },
    ),
  ],
  providers: [QueueService],
  exports: [QueueService, BullModule],
})
export class QueueModule {}
