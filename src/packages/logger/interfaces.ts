import { type Context } from 'src/packages/context';
import { FactoryProvider, ModuleMetadata } from '@nestjs/common';

/**
 * ContextLogger describes a general logger with contextual data
 */
export interface ContextLogger {
  profile?(id: string): void;

  debug(message: string, data?: LogData, profile?: string): void;
  info(message: string, data?: LogData, profile?: string): void;
  warn(message: string | Error, data?: LogData, profile?: string): void;
  error(message: string | Error, data?: LogData, profile?: string): void;
  fatal(message: string | Error, data?: LogData, profile?: string): void;
  emergency(message: string | Error, data?: LogData, profile?: string): void;
}

/**
 * ContextLogger module options
 */
export type ContextLoggerModuleOptions = {
  /**
   * ContextService instance
   */
  context: Context;
  /**
   * Logger configuration
   */
  logger?: {
    /**
     * Exclude specific sources from logging
     * Default: []
     */
    exclude?: string[];
    /**
     * Log format
     * Options: `json` | `styled`
     * Default: `json`
     */
    format?: LogFormat;
    /**
     * Log level
     * Options: `emergency` | `fatal` | `error` | `warn` | `info` | `debug`
     * Default: `info`
     */
    level?: LogLevel;
    /**
     * List of custom keys referencing data to be formatted and displayed in `styled` log output.
     * This only affects the `styled` format. `json` logs capture what is passed to the logger.
     * Recommended keys: `http`
     * Default: []
     */
    styledKeys?: string[];
  };
  /**
   * Host application metadata
   */
  metadata: {
    /**
     * Host application name
     */
    name: string;
    /**
     * Host application version
     */
    version: string;
  };
};

/**
 * ContextLogger module options (async)
 */
export type ContextLoggerModuleOptionsAsync = {
  useFactory: (
    ...args: any[]
  ) => Promise<ContextLoggerModuleOptions> | ContextLoggerModuleOptions;
} & Pick<ModuleMetadata, 'imports'> & Pick<FactoryProvider, 'inject'>;

/**
 * Log structure for error objects
 */
export type ErrorLog = {
  message: string;
  name: string;
  stack?: string;
  status?: number;
}

/**
 * Log structure
 */
export type Log = {
  level: LogLevel;
  msg: string;
  data: LogData;
  timestamp: string;
};

/**
 * Log data captured through configuration and log invocation.
 */
export type LogData = {
  /**
   * Callback function to be invoked when the log message is processed.
   */
  callback?: () => string;
  /**
   * Host application name
   */
  name?: string;
  /**
   * Host application version
   */
  version?: string;
  /**
   * Logger source name. This will be set to the value passed as `context` in the NestJS `Logger` constructor.
   * (e.g. `private readonly logger = new Logger(SomeClass.name);`)
   */
  source?: string;
  /**
   * Optional tags for labeling log messages
   */
  tags?: string | string[];
  /**
   * Context data for correlation, identity, and observability
   */
  context?: LogDataContext;
  /**
   * HTTP request/response data
   */
  http?: NodeJS.Dict<any>;
  /**
   * Error object
   */
  error?: Error;
  /**
   * Error object stack trace
   */
  stack?: string;
  /**
   * Additional custom log data
   */
  [x: string]: any;
};

/**
 * Context data for correlation, identity, and observability
 */
export type LogDataContext = {
  /**
   * Unique trace identifier for correlation.
   */
  trace_id?: string;
  /**
   * Unique tenant identifier (UUID)
   */
  tenant_id?: string;
  /**
   * Unique user identifier (UUID)
   */
  user_id?: string;
  /**
   * Unique impersonator identifier (UUID)
   */
  impersonator_id?: string;
}

/**
 * Log format options
 */
export type LogFormat = 'json' | 'styled';

/**
 * Log level options
 */
export enum LogLevel {
  Emergency = 'emergency',
  Fatal = 'fatal',
  Error = 'error',
  Warn = 'warn',
  Info = 'info',
  Debug = 'debug',
}
