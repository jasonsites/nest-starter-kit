import { mkdtemp, readFile, rm } from 'fs/promises';
import { tmpdir } from 'os';
import * as path from 'path';

import { ConfigModule, ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import {
  DummyDriver,
  Kysely,
  PostgresAdapter,
  PostgresIntrospector,
  PostgresQueryCompiler,
} from 'kysely';

import {
  KyselyMigrator,
  type KyselyMigratorOptions,
  KyselyMigratorProvider,
  KyselyModule,
  type KyselyModuleOptions,
  PostgresClient,
  PostgresClientProvider,
} from './index';

describe('Kysely dependency compatibility', () => {
  let client: Kysely<{ items: { id: number } }>;
  let directory: string;
  let options: KyselyMigratorOptions;

  beforeEach(async () => {
    client = new Kysely({
      dialect: {
        createAdapter: () => new PostgresAdapter(),
        createDriver: () => new DummyDriver(),
        createIntrospector: (db) => new PostgresIntrospector(db),
        createQueryCompiler: () => new PostgresQueryCompiler(),
      },
    });
    directory = await mkdtemp(path.join(tmpdir(), 'nsk-kysely-'));
    options = {
      client,
      logger: { log: vi.fn(), error: vi.fn() },
      migrations: { path: directory },
    };
  });

  afterEach(async () => {
    await client.destroy();
    await rm(directory, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it('preserves CommonJS query compilation and parameter binding', () => {
    const query = client.selectFrom('items').select('id')
      .where('id', 'in', [1, 2]).compile();

    expect(query.sql).toBe('select "id" from "items" where "id" in ($1, $2)');
    expect(query.parameters).toEqual([1, 2]);
  });

  it('creates a migration using the real Kysely migration constructors', async () => {
    vi.useFakeTimers({ now: new Date('2026-01-02T03:04:05.000Z') });
    try {
      const migrator = new KyselyMigrator(options);
      await migrator.make('security_update', 'export const up = async () => {};');

      await expect(readFile(
        path.join(directory, '20260102030405_security_update.ts'), 'utf8',
      )).resolves.toBe('export const up = async () => {};');
    } finally {
      vi.useRealTimers();
    }
  });

  it.each(['sync', 'async'])('resolves %s options once and shares a single client', async (mode) => {
    const config: KyselyModuleOptions = {
      Database: Kysely,
      clientOptions: {
        connection: { database: 'test', host: 'localhost', password: 'test', port: 5432, user: 'test' },
        pool: { max: 2, min: 0, connectionTimeoutMillis: 1000, idleTimeoutMillis: 1000, statementTimeout: 0 },
      },
      logger: options.logger,
      migrations: { path: 'compiled', sourcePath: directory },
    };
    const create = vi.spyOn(PostgresClient, 'create').mockReturnValue(client);
    const useFactory = vi.fn().mockResolvedValue(config);
    const registration = mode === 'sync'
      ? KyselyModule.forRoot(config)
      : KyselyModule.forRootAsync({ imports: [ConfigModule], inject: [ConfigService], useFactory });
    const app = await Test.createTestingModule({ imports: [registration] }).compile();
    try {
      if (mode === 'async') {
        expect(useFactory).toHaveBeenCalledExactlyOnceWith(expect.any(ConfigService));
      }
      expect(app.get(PostgresClientProvider)).toBe(client);
      const migrator = app.get<KyselyMigrator>(KyselyMigratorProvider);
      expect(migrator).toBeInstanceOf(KyselyMigrator);
      expect(create).toHaveBeenCalledExactlyOnceWith(config);
      await migrator.make('shared_client', 'export const up = async () => {};');
      expect(options.logger.log).toHaveBeenCalledWith(expect.stringContaining('created successfully'));
    } finally {
      await app.close();
    }
  });
});
