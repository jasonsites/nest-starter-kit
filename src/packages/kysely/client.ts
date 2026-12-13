import { PostgresDialect } from 'kysely';
import { Pool } from 'pg';

import type { KyselyClientOptions } from './interfaces';

export class PostgresClient {
  static create(options: KyselyClientOptions) {
    const { Database, clientOptions: { connection, pool } } = options;
    if (!Number.isInteger(connection.port) || connection.port < 1 || connection.port > 65535) {
      throw new Error('postgres connection port must be between 1 and 65535');
    }
    if (!Number.isInteger(pool.max) || pool.max < 1
      || !Number.isInteger(pool.min) || pool.min < 0 || pool.min > pool.max) {
      throw new Error('postgres pool bounds must satisfy 0 <= min <= max and max >= 1');
    }
    if (!Number.isInteger(pool.connectionTimeoutMillis) || pool.connectionTimeoutMillis < 1
      || !Number.isInteger(pool.idleTimeoutMillis) || pool.idleTimeoutMillis < 0
      || !Number.isInteger(pool.statementTimeout) || pool.statementTimeout < 0) {
      throw new Error('postgres pool timeouts must be non-negative integers with a positive connection timeout');
    }

    return new Database({
      ...options.kyselyConfig,
      dialect: new PostgresDialect({
        pool: new Pool({
          ...connection,
          connectionTimeoutMillis: pool.connectionTimeoutMillis,
          idleTimeoutMillis: pool.idleTimeoutMillis,
          max: pool.max,
          min: pool.min,
          statement_timeout: pool.statementTimeout,
        }),
      }),
    });
  }
}
