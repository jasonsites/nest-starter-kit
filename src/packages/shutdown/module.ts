import { DynamicModule, Module } from '@nestjs/common';

import { ShutdownModuleOptions, ShutdownModuleOptionsAsync } from './interfaces';
import { providersAsync, providersSync } from './providers';

@Module({})
export class ShutdownModule {
  static forRoot(options: ShutdownModuleOptions): DynamicModule {
    const providers = providersSync(options);

    return {
      module: ShutdownModule,
      providers: providers,
      exports: providers,
    };
  }

  static async forRootAsync(options: ShutdownModuleOptionsAsync): Promise<DynamicModule> {
    const providers = providersAsync(options);

    return {
      module: ShutdownModule,
      imports: options.imports,
      providers: providers,
      exports: providers,
    };
  }
}
