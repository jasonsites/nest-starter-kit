import { HttpException, Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import * as winston from 'winston';

import { WinstonConsoleTransport } from './transport.console';
import { type ContextLogger, type ContextLoggerModuleOptions, type ErrorLog, type LogData, LogLevel } from '../interfaces';
import { ModuleOptionsProvider } from '../tokens';

@Injectable()
export class WinstonContextLogger implements ContextLogger, OnModuleDestroy {
  readonly logger: winston.Logger;

  constructor(@Inject(ModuleOptionsProvider) private readonly options: ContextLoggerModuleOptions) {
    const transports = [WinstonConsoleTransport.create(options)];
    const loggerOptions = this.configure(transports);
    this.logger = winston.createLogger(loggerOptions);
  }

  onModuleDestroy() {
    this.logger.exceptions.unhandle();
    this.logger.rejections.unhandle();
  }

  private configure(transports: winston.transport[]): winston.LoggerOptions {
    const { combine, errors, metadata, timestamp } = winston.format;

    /**
     * These properties can be thought of as being "removed" from the `data` object of the log message,
     * and serialized at the top level. Any other object data passed as optional parameters
     * will be included in the `data` object.
     */
    const fillExcept = [
      'callback', // function - will not be serialized in json logs
      'context',
      'error',
      'http',
      'level',
      'message',
      'name',
      'source',
      'tags',
      'timestamp',
      'version',
    ];

    const format = combine(
      timestamp({ format: () => new Date().toISOString() }),
      errors({ stack: true }),
      winston.format((info: any) => {
        if (info.error && info.error instanceof Error) {
          const { message, name, stack } = info.error;
          const error: ErrorLog = { message, name, stack };
          if (info.error instanceof HttpException) {
            error.status = info.error.getStatus();
          }
          info.error = error;
        }
        return info;
      })(),
      metadata({ key: 'data', fillExcept }),
      winston.format((info: any) => {
        const data = info.data as LogData | undefined;
        if (data && Object.keys(data).length === 0) info.data = undefined;
        return info;
      })(),
    );

    const level = this.options.logger?.level || LogLevel.Info;

    const levels = Object.values(LogLevel).reduce((memo, level, idx) => {
      memo[level] = idx;
      return memo;
    }, {} as { [key: string]: number });

    return {
      format,
      level,
      levels,
      transports,
      exceptionHandlers: transports,
      rejectionHandlers: transports,
    };
  }

  private log(level: LogLevel, message: string | Error, data?: LogData, profile?: string) {
    const logData = {
      level,
      message: message instanceof Error ? message.message : message,
      error: message instanceof Error ? message : undefined,
      ...data,
    };

    if (profile) this.logger.profile(profile, logData);
    else this.logger.log(logData);
  }

  debug(message: string, data?: LogData, profile?: string) {
    if (!this.logger.isLevelEnabled(LogLevel.Debug)) return;
    if (data?.callback) {
      const { callback, ...rest } = data;
      this.log(LogLevel.Debug, callback(), rest, profile);
    } else {
      this.log(LogLevel.Debug, message, data, profile);
    }
  }

  info(message: string, data?: LogData, profile?: string) {
    this.log(LogLevel.Info, message, data, profile);
  }

  warn(message: string | Error, data?: LogData, profile?: string) {
    this.log(LogLevel.Warn, message, data, profile);
  }

  error(message: string | Error, data?: LogData, profile?: string) {
    this.log(LogLevel.Error, message, data, profile);
  }

  fatal(message: string | Error, data?: LogData, profile?: string) {
    this.log(LogLevel.Fatal, message, data, profile);
  }

  emergency(message: string | Error, data?: LogData, profile?: string) {
    this.log(LogLevel.Emergency, message, data, profile);
  }

  profile(id: string) {
    this.logger.profile(id);
  }
}
