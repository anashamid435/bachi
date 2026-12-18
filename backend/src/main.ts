// Loads the env file first: some modules read APP_ROLE and the test-tools
// switch while they are being imported.
import './config/load-env';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import type { AppConfig } from './config/app.config';
import { appRole } from './config/queue.config';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { OneMessageValidationPipe } from './common/pipes/one-message-validation.pipe';

async function bootstrap() {
  if (appRole() === 'worker') {
    new Logger('Bootstrap').error(
      'APP_ROLE=worker serves no HTTP. Start this process with `npm run start:worker`.',
    );
    process.exit(1);
  }

  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService).get<AppConfig>('app');

  // `req.ip` (throttling, audit, terms acceptance, request log) is read from
  // X-Forwarded-For through this many reverse proxies (TRUST_PROXY_HOPS).
  app.set('trust proxy', config?.trustProxyHops ?? 1);

  // Security headers. CSP is disabled because the Swagger UI (/api) serves
  // inline scripts/styles; JSON API responses are unaffected by CSP.
  app.use(helmet({ contentSecurityPolicy: false }));

  // CORS: only the website and the admin panel may call the API with
  // credentials. ('*' never matches a real origin when listed in an array.)
  const allowedOrigins = [
    process.env.FRONTEND_URL,
    process.env.ADMIN_URL,
  ].filter((origin): origin is string => Boolean(origin));
  app.enableCors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  });

  // One sentence per failing field; never Nest's stock ValidationPipe.
  app.useGlobalPipes(new OneMessageValidationPipe());
  // One error shape; unknown errors are logged and answered 500 without details.
  app.useGlobalFilters(new AllExceptionsFilter());
  // Lets queue workers finish their job on shutdown.
  app.enableShutdownHooks();

  const appName = process.env.APP_NAME ?? 'Bachi';

  // Swagger configuration
  const swaggerConfig = new DocumentBuilder()
    .setTitle(`${appName} API`)
    .setDescription(`API documentation for ${appName}`)
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api', app, document);

  const port = process.env.PORT ?? 5614;

  await app.listen(port);
}
void bootstrap();
