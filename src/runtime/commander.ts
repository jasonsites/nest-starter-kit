import { ClsService } from 'src/packages/context';
import { KyselyMigrator, KyselyMigratorProvider, PostgresClientProvider } from 'src/packages/kysely';
import { ContextLoggerProvider as ContextLogger } from 'src/packages/logger';
import { NestFactory } from '@nestjs/core';
import { Database, DatabaseSeeder } from 'src/database';
import { CommanderModule } from 'src/modules/app/commander.module';

const commands = ['db:reset', 'db:seed', 'db:migrate:make', 'db:migrate', 'db:migrate:up', 'db:migrate:down', 'db:migrate:earliest'];

export async function commander(command: string, argument?: string): Promise<void> {
  const count = validateCommand(command, argument);
  // One-shot database maintenance is not subject to the API statement timeout.
  process.env.PGCONN_STATEMENT_TIMEOUT_MS = '0';
  const app = await NestFactory.createApplicationContext(CommanderModule, { bufferLogs: true });
  try {
    app.useLogger(app.get(ContextLogger));
    const migrator = app.get<KyselyMigrator>(KyselyMigratorProvider);
    const seeder = app.get(DatabaseSeeder);
    const cls = app.get(ClsService);
    switch (command) {
      case 'db:reset': await cls.run(() => seeder.reset()); break;
      case 'db:seed': await cls.run(() => seeder.seed()); break;
      case 'db:migrate:make': await migrator.make(argument); break;
      case 'db:migrate': await migrator.toLatest(); break;
      case 'db:migrate:up': await migrator.up(count); break;
      case 'db:migrate:down': await migrator.down(count); break;
      case 'db:migrate:earliest': await migrator.toEarliest(); break;
    }
  } finally {
    try {
      await app.get<Database>(PostgresClientProvider).destroy();
    } finally {
      await app.close();
    }
  }
}

export function validateCommand(command: string, argument?: string): number | undefined {
  if (!commands.includes(command)) throw new Error(`unknown command: ${command}`);
  if (command === 'db:migrate:make') {
    if (!argument || !/^[a-zA-Z0-9_-]+$/.test(argument)) {
      throw new Error('db:migrate:make requires a migration name (letters, numbers, underscores or hyphens)');
    }
    return undefined;
  }
  if (command === 'db:migrate:up' || command === 'db:migrate:down') {
    const count = argument === undefined ? 1 : Number(argument);
    if (!Number.isSafeInteger(count) || count < 1) throw new Error('migration count must be a positive integer');
    return count;
  }
  if (argument !== undefined) throw new Error(`${command} does not accept a positional argument`);
  return undefined;
}
