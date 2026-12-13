import { DynamicModule, Global, Module } from '@nestjs/common';

import type { KyselyModuleOptions, KyselyModuleOptionsAsync } from './interfaces';
import { ModuleOptionsProvider, providers } from './providers';
import { KyselyMigratorProvider, PostgresClientProvider } from './tokens';

@Global()
@Module({
  providers,
  exports: [PostgresClientProvider, KyselyMigratorProvider],
})
export class KyselyModule {
  static forRoot(options: KyselyModuleOptions): DynamicModule {
    return {
      module: KyselyModule,
      providers: [{ provide: ModuleOptionsProvider, useValue: options }],
    };
  }

  static forRootAsync({ imports, inject, useFactory }: KyselyModuleOptionsAsync): DynamicModule {
    return {
      module: KyselyModule,
      imports,
      providers: [{ provide: ModuleOptionsProvider, inject, useFactory }],
    };
  }
}
