import type { Provider } from '@nestjs/common';
import type { Kysely } from 'kysely';

import { PostgresClient } from './client';
import type { KyselyModuleOptions } from './interfaces';
import { KyselyMigrator } from './migrator';
import { KyselyMigratorProvider, PostgresClientProvider } from './tokens';

export const ModuleOptionsProvider = Symbol('KYSELY_MODULE_OPTIONS');

export const providers: Provider[] = [
  {
    provide: PostgresClientProvider,
    inject: [ModuleOptionsProvider],
    useFactory: (options: KyselyModuleOptions) => PostgresClient.create(options),
  },
  {
    provide: KyselyMigratorProvider,
    inject: [PostgresClientProvider, ModuleOptionsProvider],
    useFactory: (client: Kysely<any>, { logger, migrations }: KyselyModuleOptions) =>
      new KyselyMigrator({ client, logger, migrations }),
  },
];
