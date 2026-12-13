import { DynamicModule, Global, Module } from '@nestjs/common';

import { ContextLoggerModuleOptions, ContextLoggerModuleOptionsAsync } from './interfaces';
import { providersAsync, providersSync } from './providers';
import { ContextLoggerProvider, WinstonLoggerProvider } from './tokens';

@Global()
@Module({})
export class ContextLoggerModule {
  static forRoot(options: ContextLoggerModuleOptions): DynamicModule {
    const providers = providersSync(options);

    return {
      module: ContextLoggerModule,
      providers: providers,
      exports: [ContextLoggerProvider, WinstonLoggerProvider],
    };
  }

  static async forRootAsync(options: ContextLoggerModuleOptionsAsync): Promise<DynamicModule> {
    const providers = providersAsync(options);

    return {
      module: ContextLoggerModule,
      imports: options.imports,
      providers: providers,
      exports: [ContextLoggerProvider, WinstonLoggerProvider],
    };
  }
}
