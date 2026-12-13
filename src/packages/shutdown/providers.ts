import { Provider } from '@nestjs/common';

import { ShutdownModuleOptions, ShutdownModuleOptionsAsync } from './interfaces';
import { ShutdownService } from './service';
import { ShutdownServiceProvider } from './tokens';

export function providersSync(options: ShutdownModuleOptions): Provider[] {
  const service = {
    provide: ShutdownServiceProvider,
    useValue: new ShutdownService(options),
  };

  return [service];
}

export function providersAsync(options: ShutdownModuleOptionsAsync): Provider[] {
  const service = {
    provide: ShutdownServiceProvider,
    inject: options.inject,
    useFactory: async (...args: any) => {
      const resolvedOptions = await options.useFactory(...args);
      return new ShutdownService(resolvedOptions);
    },
  };

  return [service];
}
