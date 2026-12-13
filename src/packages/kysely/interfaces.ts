import type { FactoryProvider, LoggerService, ModuleMetadata } from '@nestjs/common';
import type { Kysely, KyselyConfig } from 'kysely';

export type PostgresClientOptions = {
  connection: {
    database: string;
    host: string;
    password: string;
    port: number;
    user: string;
  };
  pool: {
    connectionTimeoutMillis: number;
    idleTimeoutMillis: number;
    max: number;
    min: number;
    statementTimeout: number;
  };
};

export type KyselyClientOptions = {
  Database: new (config: KyselyConfig) => Kysely<any>;
  clientOptions: PostgresClientOptions;
  kyselyConfig?: Omit<KyselyConfig, 'dialect'>;
};

export type KyselyModuleOptions = KyselyClientOptions & {
  logger: Pick<LoggerService, 'log' | 'error'>;
  migrations: {
    /** Compiled migrations to execute, relative to cwd or absolute. */
    path: string;
    /** TypeScript source directory for new migrations. Defaults to `path`. */
    sourcePath?: string;
  };
};

export type KyselyMigratorOptions = Pick<KyselyModuleOptions, 'logger' | 'migrations'> & {
  client: Kysely<any>;
};

export type KyselyModuleOptionsAsync = Pick<ModuleMetadata, 'imports'>
  & Pick<FactoryProvider<KyselyModuleOptions>, 'inject' | 'useFactory'>;
