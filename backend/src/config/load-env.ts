import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import * as dotenv from 'dotenv';

/**
 * Loads `.env.<NODE_ENV>` (or `.env`) into `process.env` before any module
 * reads it. Imported first by `main.ts`, `worker.ts` and the migration data
 * source, because some modules decide what to register from the environment
 * (`APP_ROLE`, `testToolsOn()`) before `ConfigModule` has run. Variables
 * already set in the environment win; a missing file is not an error (staging
 * sets everything in the environment). `ConfigModule` still validates them.
 */
const env = process.env.NODE_ENV;
const file = resolve(process.cwd(), env ? `.env.${env}` : '.env');

if (existsSync(file)) {
  dotenv.config({ path: file, quiet: true });
}
