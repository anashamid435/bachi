import '../config/load-env';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from '../config/typeorm.config';

/**
 * The data source the TypeORM CLI uses: `npm run migration:run`, `revert`,
 * `show`, `generate` (from TypeScript) and `migration:run:prod` (compiled).
 */
export default new DataSource(buildDataSourceOptions());
