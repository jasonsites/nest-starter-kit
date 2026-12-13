import { promises as fs } from 'fs';
import * as path from 'path';

import { Injectable } from '@nestjs/common';
import { FileMigrationProvider, Migrator, NO_MIGRATIONS } from 'kysely';

import type { KyselyMigratorOptions } from './interfaces';

@Injectable()
export class KyselyMigrator {
  private readonly logger: KyselyMigratorOptions['logger'];
  private readonly migrator: Migrator;

  private static readonly statusMap = {
    Success: 'succeeded',
    Error: 'failed',
    NotExecuted: 'skipped',
  };

  constructor(private readonly options: KyselyMigratorOptions) {
    this.logger = options.logger;

    const migrationFolder = path.isAbsolute(options.migrations.path)
      ? options.migrations.path
      : path.join(process.cwd(), options.migrations.path);

    this.migrator = new Migrator({
      // The application owns the shared connection, including cleanup on failure.
      db: options.client,
      provider: new FileMigrationProvider({
        fs,
        path,
        migrationFolder,
      }),
    });
  }

  async make(identifier?: string, fileContent?: string) {
    if (!identifier) throw new Error('migration name not provided');

    const sourcePath = this.options.migrations.sourcePath ?? this.options.migrations.path;
    const resolvedSourcePath = path.isAbsolute(sourcePath)
      ? sourcePath
      : path.join(process.cwd(), sourcePath);

    const prefix = new Date().toISOString().replace(/[-:T]|\.\d{3}Z?/g, '');
    const name = `${prefix}_${identifier}.ts`;
    const filepath = path.join(resolvedSourcePath, name);
    const content = fileContent ?? this.content();

    await fs.writeFile(filepath, content, 'utf8');

    this.logger.log(`Migration file '${name}' created successfully.`);
  }

  async toLatest() {
    this.logger.log('migrating database to latest');
    const { error, results } = await this.migrator.migrateToLatest();

    if (error) {
      this.logger.error(`failed to migrate ${error}`);
      throw error;
    }

    results?.forEach((mr) => {
      const { status, migrationName } = mr;
      this.logger.log(`migration '${migrationName}' ${KyselyMigrator.statusMap[status]}`);
    });

    this.logger.log('migrations complete');
  }

  async toEarliest() {
    this.logger.log('migrating database to earliest');
    const { error, results } = await this.migrator.migrateTo(NO_MIGRATIONS);

    if (error) {
      this.logger.error(`failed to migrate ${error}`);
      throw error;
    }

    results?.forEach((mr) => {
      const { status, migrationName } = mr;
      this.logger.log(`migration '${migrationName}' ${KyselyMigrator.statusMap[status]}`);
    });

    this.logger.log('migrations complete');
  }

  /**
   * Migrates up or down to the desired migration. Does not run the down of the named migration.
   *
   * @param name The name of the migration to migrate to, without its extension.
   */
  async to(name: string) {
    this.logger.log(`migrating database to ${name}`);
    const { error, results } = await this.migrator.migrateTo(name);

    if (error) {
      this.logger.error(`failed to migrate ${error}`);
      throw error;
    }

    results?.forEach((mr) => {
      const { direction, status, migrationName } = mr;
      this.logger.log(`migration '${migrationName}' ${direction} ${KyselyMigrator.statusMap[status]}`);
    });

    this.logger.log('migrations complete');
  }

  async up(n: number = 1) {
    this.logger.log(`migrating database up ${n} migration(s)`);

    for (let i = 0; i < n; i++) {
      const { error, results } = await this.migrator.migrateUp();

      if (error) {
        this.logger.error(`failed to migrate ${error}`);
        throw error;
      }

      results?.forEach((mr) => {
        const { status, migrationName } = mr;
        this.logger.log(`migration '${migrationName}' ${KyselyMigrator.statusMap[status]}`);
      });
    }

    this.logger.log('migrations complete');
  }

  async down(n: number = 1) {
    this.logger.log(`migrating database down ${n} migration(s)`);

    for (let i = 0; i < n; i++) {
      const { error, results } = await this.migrator.migrateDown();

      if (error) {
        this.logger.error(`failed to migrate ${error}`);
        throw error;
      }

      results?.forEach((mr) => {
        const { status, migrationName } = mr;
        this.logger.log(`migration '${migrationName}' ${KyselyMigrator.statusMap[status]}`);
      });
    }

    this.logger.log('migrations complete');
  }

  private content() {
    return `import { Kysely, sql } from 'kysely';

export async function down(client: Kysely<any>): Promise<void> {
  const raw = sql\`\`;
  await raw.execute(client);
}

export async function up(client: Kysely<any>): Promise<void> {
  const raw = sql\`\`;
  await raw.execute(client);
}`;
  }
}
