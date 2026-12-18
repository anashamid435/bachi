import { join } from 'node:path';
import type { DataSourceOptions } from 'typeorm';

/** `ts` under ts-node (the migration CLI in development), `js` once compiled. */
const SOURCE_EXT = __filename.endsWith('.ts') ? 'ts' : 'js';

/**
 * Connection options shared by the migration CLI (`database/data-source.ts`).
 * The app itself connects through `TypeOrmModule` with the same values from
 * `database.config.ts`. The schema only ever changes through migrations.
 */
export function buildDataSourceOptions(
  env: NodeJS.ProcessEnv = process.env,
): DataSourceOptions {
  const srcRoot = join(__dirname, '..');
  return {
    type: 'postgres',
    host: env.DATABASE_HOST || 'localhost',
    port: Number(env.DATABASE_PORT || 5432),
    username: env.DATABASE_USERNAME,
    password: env.DATABASE_PASSWORD,
    database: env.DATABASE_NAME,
    synchronize: false,
    // UUID defaults use the built-in gen_random_uuid(); nothing to install.
    uuidExtension: 'pgcrypto',
    entities: [join(srcRoot, '**', `*.entity.${SOURCE_EXT}`)],
    migrations: [join(srcRoot, 'migrations', `*.${SOURCE_EXT}`)],
    migrationsTableName: 'migrations',
  };
}
