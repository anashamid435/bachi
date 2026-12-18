import { randomUUID } from 'node:crypto';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AdminNotification } from '@/admin-notifications/entities/admin-notification.entity';
import { AdminNotificationsService } from '@/admin-notifications/providers/admin-notifications.service';
import { escapeLike } from '@/common/helpers/sql.helper';
import { MutationIdempotencyService } from '@/common/idempotency/mutation-idempotency.service';
import { PaginationQueryDto } from '@/common/pagination/dtos/pagination-query.dto';
import { Paginated } from '@/common/pagination/interfaces/paginated.interface';
import { PaginationProvider } from '@/common/pagination/providers/pagination.provider';
import { AnalyticsEvent } from '@/events/analytics-event.entity';
import { DomainEventsService } from '@/events/providers/domain-events.service';
import {
  PlatformSettingsService,
  PlatformSettingsSnapshot,
} from '@/settings/providers/platform-settings.service';
import { DEV_ACTOR_ID } from '../../dev.constants';
import { DevCoreCheckItem } from '../dev-core-check-item.entity';
import { CreateCoreCheckItemDto } from '../dtos/create-core-check-item.dto';

/** Thrown inside the alert transaction to make it roll back. */
class RollbackRequested extends Error {}

/** The Day 2 checks, each through the real service it exercises. */
@Injectable()
export class CoreCheckService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(DevCoreCheckItem)
    private readonly items: Repository<DevCoreCheckItem>,
    @InjectRepository(AdminNotification)
    private readonly alerts: Repository<AdminNotification>,
    @InjectRepository(AnalyticsEvent)
    private readonly analyticsEvents: Repository<AnalyticsEvent>,
    private readonly pagination: PaginationProvider,
    private readonly idempotency: MutationIdempotencyService,
    private readonly notifications: AdminNotificationsService,
    private readonly events: DomainEventsService,
    private readonly settings: PlatformSettingsService,
  ) {}

  /** Newest first, cut and counted in SQL. */
  listItems(query: PaginationQueryDto): Promise<Paginated<DevCoreCheckItem>> {
    const builder = this.items
      .createQueryBuilder('item')
      .orderBy('item.createdAt', 'DESC')
      .addOrderBy('item.id', 'DESC');
    if (query.search) {
      builder.where("item.label ILIKE :search ESCAPE '\\'", {
        search: `%${escapeLike(query.search)}%`,
      });
    }
    return this.pagination.paginateQueryBuilder(builder, query);
  }

  /** One row per `Idempotency-Key`; a retry gets the first answer. */
  createItem(key: string, body: CreateCoreCheckItemDto) {
    return this.dataSource.transaction((manager) =>
      this.idempotency.execute(
        manager,
        DEV_ACTOR_ID,
        'dev.core_check.item.create',
        key,
        { label: body.label },
        async (tx) => {
          const item = await tx.save(
            tx.create(DevCoreCheckItem, { label: body.label }),
          );
          return { id: item.id, label: item.label, createdAt: item.createdAt };
        },
      ),
    );
  }

  /** Writes an alert in a transaction that commits, or throws and rolls back. */
  async alert(rollback: boolean, sourceKey?: string) {
    const key = sourceKey ?? `dev-core-check:${randomUUID()}`;
    let storedInTransaction = false;
    try {
      await this.dataSource.transaction(async (manager) => {
        storedInTransaction = await this.notifications.notify(
          {
            kind: 'dev_core_check',
            sourceKey: key,
            title: 'Core check alert',
            body: rollback
              ? 'Written in a transaction that rolls back.'
              : 'Written in a transaction that commits.',
          },
          manager,
        );
        if (rollback) throw new RollbackRequested();
      });
    } catch (error) {
      if (!(error instanceof RollbackRequested)) throw error;
    }
    const storedRows = await this.alerts.countBy({ sourceKey: key });
    return { sourceKey: key, rollback, storedInTransaction, storedRows };
  }

  /** Publishes the test event and, for `deliveries` 2, queues it once more. */
  async event(deliveries: number) {
    const envelope = await this.events.publish(
      'dev.core_check',
      { checkId: randomUUID() },
      { actorId: DEV_ACTOR_ID },
    );
    if (!envelope) {
      throw new ServiceUnavailableException(
        'The test event was not published. The API log says why.',
      );
    }
    for (let delivery = 2; delivery <= deliveries; delivery += 1) {
      await this.events.redeliver(envelope, delivery);
    }
    return { eventId: envelope.id, deliveries };
  }

  /** How many `analytics_events` rows the event left (1 once handled). */
  async eventRows(eventId: string) {
    const storedRows = await this.analyticsEvents.countBy({ eventId });
    return { eventId, storedRows };
  }

  settingsInForce(): Promise<PlatformSettingsSnapshot> {
    return this.settings.currentVersion();
  }
}
