import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { AuthsModule } from './auths/auths.module';
import { MailsModule } from './mails/mails.module';
import { AdminModule } from './admin/admin.module';
import databaseConfig, { DatabaseConfig } from './config/database.config';
import appConfig from './config/app.config';
import mailConfig from './config/mail.config';
import throttleConfig from './config/throttle.config';
import redisConfig from './config/redis.config';
import queueConfig from './config/queue.config';
import jwtConfig from './config/jwt.config';
import validationSchema from './config/env.validation';
import { AccessTokenGuard } from './auths/guards/access-token.guard';
import { AdminGuard } from './auths/guards/admin.guard';
import { AuthenticationGuard } from './auths/guards/authentication.guard';
import { DataResponseInterceptor } from './common/interceptors/data-response.interceptor';
import { ResponseTransformInterceptor } from './common/interceptors/response-transform.interceptor';
import { AssetUrlTransformer } from './common/transformers/asset-url.transformer';
import { RESPONSE_TRANSFORMERS } from './common/transformers/response-transformer.interface';
import { LoggerMiddleware } from './common/middleware/logger.middleware';
import { PaginationModule } from './common/pagination/pagination.module';
import { IdempotencyModule } from './common/idempotency/idempotency.module';
import { testToolsOn } from './common/helpers/test-tools.helper';
import { RedisModule } from './redis/redis.module';
import { QueueModule } from './queue/queue.module';
import { EventsModule } from './events/events.module';
import { ThrottleModule } from './throttle/throttle.module';
import { IpThrottlerGuard } from './throttle/guards/ip-throttler.guard';
import { UserThrottlerGuard } from './throttle/guards/user-throttler.guard';
import { AdminNotificationsModule } from './admin-notifications/admin-notifications.module';
import { SettingsModule } from './settings/settings.module';
import { CoreCheckModule } from './dev/core-check/core-check.module';
// Lines below "cfsa:" markers are managed by create-fullstack-app add-ons. Keep the markers.
// cfsa:imports

const ENV = process.env.NODE_ENV;

/** `/dev/...` routes, registered only when test tools are on. */
const TEST_TOOL_MODULES = testToolsOn() ? [CoreCheckModule] : [];

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [
        databaseConfig,
        appConfig,
        mailConfig,
        throttleConfig,
        redisConfig,
        queueConfig,
      ],
      validationSchema,
      envFilePath: !ENV ? '.env' : `.env.${ENV}`,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        const dbConfig = configService.get<DatabaseConfig>('database');
        if (!dbConfig) {
          throw new Error('Database config not found');
        }
        return {
          type: 'postgres',
          host: dbConfig.host,
          port: dbConfig.port,
          username: dbConfig.user,
          password: dbConfig.password,
          database: dbConfig.name,
          // The schema changes only through migrations (npm run migration:run).
          synchronize: false,
          autoLoadEntities: true,
          extra: {
            statement_timeout: 20000,
            query_timeout: 20000,
            connectionTimeoutMillis: 10000,
            idleTimeoutMillis: 30000,
          },
        };
      },
      inject: [ConfigService],
    }),
    ConfigModule.forFeature(jwtConfig),
    JwtModule.registerAsync(jwtConfig.asProvider()),
    PaginationModule,
    IdempotencyModule,
    RedisModule,
    QueueModule,
    EventsModule,
    ThrottleModule,
    AdminNotificationsModule,
    SettingsModule,
    UsersModule,
    AuthsModule,
    MailsModule,
    AdminModule,
    ...TEST_TOOL_MODULES,
    // cfsa:modules
  ],
  controllers: [AppController],
  providers: [
    AppService,
    AccessTokenGuard,
    AdminGuard,
    // Global guards run in this order: per-IP throttling, authentication,
    // then per-account throttling.
    {
      provide: APP_GUARD,
      useExisting: IpThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: AuthenticationGuard,
    },
    {
      provide: APP_GUARD,
      useExisting: UserThrottlerGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: DataResponseInterceptor,
    },
    AssetUrlTransformer,
    {
      provide: RESPONSE_TRANSFORMERS,
      useFactory: (assetUrl: AssetUrlTransformer) => [assetUrl],
      inject: [AssetUrlTransformer],
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseTransformInterceptor,
    },
    // cfsa:providers
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes('*');
  }
}
