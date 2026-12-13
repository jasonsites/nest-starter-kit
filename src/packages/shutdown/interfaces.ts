import { FactoryProvider, INestApplication, ModuleMetadata, ShutdownSignal } from '@nestjs/common';

export type ShutdownModuleOptions = {
  /**
   * Cleanup function invoked on application shutdown.
   */
  cleanup: (app: INestApplication, signal?: string) => any;
  /**
   * Duration (ms) before forcefully terminating remaining connections.
   * Default: 5000
   */
  timeout?: number;
}

export type ShutdownModuleOptionsAsync = {
  useFactory: (
    ...args: any[]
  ) => Promise<ShutdownModuleOptions> | ShutdownModuleOptions;
} & Pick<ModuleMetadata, 'imports'> & Pick<FactoryProvider, 'inject'>;

export type ShutdownServiceInitConfiguration = {
  /**
   * NestJS application instance.
   */
  app: INestApplication;
  /**
   * Shutdown signal list the application should listen for.
   * Default: all signals
   */
  signals?: ShutdownSignal[] | string[];
}
