import { Provider } from '@nestjs/common';

import { ContextLoggerAdapter } from './adapter';
import {
  ContextLogger,
  ContextLoggerModuleOptions,
  ContextLoggerModuleOptionsAsync,
} from './interfaces';
import { ContextLoggerService } from './service';
import {
  ContextLoggerProvider,
  LoggerPluginProvider,
  ModuleOptionsProvider,
  WinstonLoggerProvider,
} from './tokens';
import { WinstonContextLogger } from './winston';

export function providersSync(options: ContextLoggerModuleOptions): Provider[] {
  const moduleOptionsProvider = {
    provide: ModuleOptionsProvider,
    useValue: options,
  };

  const contextLoggerProvider = {
    provide: ContextLoggerProvider,
    inject: [ContextLoggerService],
    useFactory: (logger: ContextLogger) => new ContextLoggerAdapter(logger),
  };

  const loggerPluginProvider = {
    provide: LoggerPluginProvider,
    useClass: WinstonContextLogger,
  };

  const winstonLoggerProvider = {
    provide: WinstonLoggerProvider,
    inject: [LoggerPluginProvider],
    useFactory: (wcl: WinstonContextLogger) => wcl.logger,
  };

  return [
    ContextLoggerService,
    contextLoggerProvider,
    loggerPluginProvider,
    moduleOptionsProvider,
    winstonLoggerProvider,
  ];
}

export function providersAsync(options: ContextLoggerModuleOptionsAsync): Provider[] {
  const moduleOptionsProvider = {
    provide: ModuleOptionsProvider,
    inject: options.inject,
    useFactory: async (...args: any[]) => options.useFactory(...args),
  };

  const contextLoggerProvider = {
    provide: ContextLoggerProvider,
    inject: [ContextLoggerService],
    useFactory: async (logger: ContextLogger) => new ContextLoggerAdapter(logger),
  };

  const loggerPluginProvider = {
    provide: LoggerPluginProvider,
    useClass: WinstonContextLogger,
  };

  const winstonLoggerProvider = {
    provide: WinstonLoggerProvider,
    inject: [LoggerPluginProvider],
    useFactory: (wcl: WinstonContextLogger) => wcl.logger,
  };

  return [
    ContextLoggerService,
    contextLoggerProvider,
    loggerPluginProvider,
    moduleOptionsProvider,
    winstonLoggerProvider,
  ];
}
