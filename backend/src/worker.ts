import './config/load-env';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { appRole } from './config/queue.config';

/**
 * Runs the job processors without serving HTTP: `npm run start:worker`
 * (`start:worker:dev` locally). For production's split, with `APP_ROLE=worker`
 * here and `APP_ROLE=api` on the API. With `APP_ROLE=all` (the default), the
 * API process runs the jobs itself and this entry is not needed.
 */
async function bootstrap(): Promise<void> {
  const logger = new Logger('Worker');
  if (appRole() === 'api') {
    logger.error(
      'APP_ROLE=api runs no jobs. Set APP_ROLE=worker for this process.',
    );
    process.exit(1);
  }
  const app = await NestFactory.createApplicationContext(AppModule);
  app.enableShutdownHooks();
  logger.log(`Running jobs (APP_ROLE=${appRole()})`);
}

void bootstrap();
