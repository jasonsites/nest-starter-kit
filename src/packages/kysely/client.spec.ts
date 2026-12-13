import { Kysely } from 'kysely';
import { Pool } from 'pg';

import { PostgresClient } from './client';
import type { KyselyClientOptions } from './interfaces';

vi.mock('pg', () => ({ Pool: vi.fn(function() {}) }));

describe('local Postgres client configuration', () => {
  const options = (): KyselyClientOptions => ({
    Database: Kysely,
    clientOptions: {
      connection: { database: 'test', host: 'localhost', password: 'test', port: 5432, user: 'test' },
      pool: { max: 2, min: 0, connectionTimeoutMillis: 10000, idleTimeoutMillis: 30000, statementTimeout: 30000 },
    },
  });

  beforeEach(() => vi.clearAllMocks());

  it('passes optional Kysely plugins to the configured database', () => {
    const plugin = {
      transformQuery: vi.fn(({ node }) => node),
      transformResult: vi.fn(async ({ result }) => result),
    };
    const client = PostgresClient.create({ ...options(), kyselyConfig: { plugins: [plugin] } });
    client.selectFrom('book').selectAll().compile();
    expect(plugin.transformQuery).toHaveBeenCalledOnce();
  });

  it('passes connection and timeout guardrails to the pool', () => {
    const input = options();
    const client = PostgresClient.create(input);
    expect(client).toBeInstanceOf(Kysely);
    expect(Pool).toHaveBeenCalledWith({
      ...input.clientOptions.connection,
      max: 2, min: 0, connectionTimeoutMillis: 10000, idleTimeoutMillis: 30000, statement_timeout: 30000,
    });
  });

  it.each([
    { max: 0 }, { min: -1 }, { min: 3 }, { connectionTimeoutMillis: 0 },
    { idleTimeoutMillis: NaN }, { statementTimeout: -1 },
  ])('rejects invalid pool configuration %j without opening a pool', (override) => {
    const input = options();
    Object.assign(input.clientOptions.pool, override);
    expect(() => PostgresClient.create(input)).toThrow('postgres pool');
    expect(Pool).not.toHaveBeenCalled();
  });

  it('allows zero statement timeout for one-shot maintenance', () => {
    const input = options();
    input.clientOptions.pool.statementTimeout = 0;
    expect(() => PostgresClient.create(input)).not.toThrow();
  });
});
