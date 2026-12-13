import { ContextLoggerProvider } from 'src/packages/logger';
import { ShutdownModule, ShutdownModuleOptions } from 'src/packages/shutdown';
import { INestApplication, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Database } from 'src/database';
import { PostgresClientProvider } from 'src/packages/kysely';

@Module({
  imports: [
    ShutdownModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService): ShutdownModuleOptions => {
        const timeout = config.get<number>('app.shutdown.timeout');
        if (timeout == null || !Number.isFinite(timeout) || timeout <= 0) {
          throw new Error('app.shutdown.timeout must be positive');
        }
        return {
          timeout,
          cleanup: async (app: INestApplication) => {
            const logger = app.get(ContextLoggerProvider);
            logger.log('Shutdown initiated');
            await app.get<Database>(PostgresClientProvider).destroy();
            logger.log('Database connection pool closed');
          },
        };
      },
    }),
  ],
  exports: [ShutdownModule],
})
export class GracefulShutdownModule {}
