import { ClsService } from 'src/packages/context';
import { KyselyMigratorProvider, PostgresClientProvider } from 'src/packages/kysely';
import { ContextLoggerProvider } from 'src/packages/logger';
import { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DatabaseSeeder } from 'src/database';

import { commander, validateCommand } from './commander';

describe('database commander', () => {
  const originalTimeout = process.env.PGCONN_STATEMENT_TIMEOUT_MS;
  const migrator = {
    make: vi.fn(), toLatest: vi.fn(), up: vi.fn(), down: vi.fn(), toEarliest: vi.fn(),
  };
  const seeder = { reset: vi.fn(), seed: vi.fn() };
  const database = { destroy: vi.fn() };
  const cls = { run: vi.fn((callback: () => Promise<void>) => callback()) };
  const logger = { log: vi.fn(), error: vi.fn() };
  const providers = new Map<unknown, unknown>([
    [KyselyMigratorProvider, migrator], [DatabaseSeeder, seeder], [PostgresClientProvider, database],
    [ClsService, cls], [ContextLoggerProvider, logger],
  ]);
  const app = {
    get: vi.fn((token: unknown) => providers.get(token)),
    useLogger: vi.fn(),
    close: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(NestFactory, 'createApplicationContext')
      .mockResolvedValue(app as unknown as INestApplicationContext);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalTimeout === undefined) delete process.env.PGCONN_STATEMENT_TIMEOUT_MS;
    else process.env.PGCONN_STATEMENT_TIMEOUT_MS = originalTimeout;
  });

  it.each(['0', '-1', '1.5', 'NaN', '2junk', '', '9007199254740992'])('rejects invalid step count %j', (count) => {
    expect(() => validateCommand('db:migrate:up', count)).toThrow('positive integer');
  });

  it('rejects unknown commands and unsafe migration names before bootstrapping', async () => {
    await expect(commander('unknown')).rejects.toThrow('unknown command');
    await expect(commander('db:migrate:make', '../bad')).rejects.toThrow('migration name');
    await expect(commander('db:migrate:make')).rejects.toThrow('migration name');
    await expect(commander('db:seed', 'unexpected')).rejects.toThrow('positional argument');
    expect(NestFactory.createApplicationContext).not.toHaveBeenCalled();
  });

  it.each(['up', 'down'] as const)('passes numeric counts to migrate:%s and closes resources', async (direction) => {
    await commander(`db:migrate:${direction}`, '2');
    expect(migrator[direction]).toHaveBeenCalledWith(2);
    expect(database.destroy).toHaveBeenCalledTimes(1);
    expect(app.close).toHaveBeenCalledTimes(1);
    expect(process.env.PGCONN_STATEMENT_TIMEOUT_MS).toBe('0');
  });

  it('defaults migration steps to one', async () => {
    await commander('db:migrate:up');
    expect(migrator.up).toHaveBeenCalledWith(1);
  });

  it.each(['reset', 'seed'] as const)('runs %s in CLS context', async (command) => {
    await commander(`db:${command}`);
    expect(cls.run).toHaveBeenCalledTimes(1);
    expect(seeder[command]).toHaveBeenCalledTimes(1);
  });

  it('closes the database and application after a failed migration', async () => {
    migrator.toLatest.mockRejectedValueOnce(new Error('migration failed'));
    await expect(commander('db:migrate')).rejects.toThrow('migration failed');
    expect(database.destroy).toHaveBeenCalledTimes(1);
    expect(app.close).toHaveBeenCalledTimes(1);
  });

  it('still closes the application when database cleanup fails', async () => {
    database.destroy.mockRejectedValueOnce(new Error('cleanup failed'));
    await expect(commander('db:migrate')).rejects.toThrow('cleanup failed');
    expect(app.close).toHaveBeenCalledTimes(1);
  });
});
