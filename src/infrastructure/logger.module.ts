import { ContextModule, ContextService } from 'src/packages/context';
import { ContextLoggerModule, ContextLoggerModuleOptions } from 'src/packages/logger';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [
    ContextLoggerModule.forRootAsync({
      imports: [ConfigModule, ContextModule],
      inject: [ConfigService, ContextService],
      useFactory: (config: ConfigService, context: ContextService): ContextLoggerModuleOptions => {
        const logger = config.get('logger');
        const metadata = config.get('app.metadata');
        if (!logger || !metadata) throw new Error('logger/metadata configuration missing');
        return { context, logger, metadata };
      },
    }),
  ],
  exports: [ContextLoggerModule],
})
export class LoggerModule {}
