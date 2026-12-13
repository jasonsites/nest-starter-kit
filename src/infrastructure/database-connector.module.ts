import { resolve } from 'node:path';

import { type LoggerService, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Database } from 'src/database';
import { KyselyModule, KyselyModuleOptions } from 'src/packages/kysely';
import { ContextLoggerProvider } from 'src/packages/logger';

import { LoggerModule } from './logger.module';

@Module({
  imports: [
    KyselyModule.forRootAsync({
      imports: [ConfigModule, LoggerModule],
      inject: [ConfigService, ContextLoggerProvider],
      useFactory: (config: ConfigService, logger: LoggerService): KyselyModuleOptions => ({
        Database,
        clientOptions: config.getOrThrow('postgres.options'),
        logger,
        migrations: {
          path: resolve(__dirname, '../database/migrations'),
          sourcePath: resolve(process.cwd(), 'src/database/migrations'),
        },
      }),
    }),
  ],
  exports: [KyselyModule],
})
export class DatabaseConnectorModule {}
