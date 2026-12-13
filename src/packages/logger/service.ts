import { type Context } from 'src/packages/context';
import { Inject, Injectable, Scope } from '@nestjs/common';

import type { ContextLogger, ContextLoggerModuleOptions, LogData, LogDataContext } from './interfaces';
import { LoggerPluginProvider, ModuleOptionsProvider } from './tokens';

const DEFAULT_EXCLUDED_SOURCES: string[] = [];

/**
 * ContextLoggerService is a generic logger that takes module options to augment incoming log data
 * with configuration data (`exclude`, `name`, `version`.) It also attaches the `trace_id` from context,
 * and stringifies any incoming `tags` if present.
 * It is not NestJS-specific, but applies a LoggerPlugin (WinstonContextLogger) to the handle the actual logging.
 */
@Injectable({ scope: Scope.TRANSIENT })
export class ContextLoggerService implements ContextLogger {
  private context: Context;
  private exclude: string[];
  private name: string;
  private version: string;

  constructor(
    @Inject(ModuleOptionsProvider) readonly options: ContextLoggerModuleOptions,
    @Inject(LoggerPluginProvider) private readonly logger: ContextLogger,
  ) {
    this.context = options.context;
    this.exclude = options.logger?.exclude || DEFAULT_EXCLUDED_SOURCES;
    this.name = options.metadata.name;
    this.version = options.metadata.version;
  }

  private augmentData(data?: LogData): LogData {
    const { name, version } = this;

    const tags = Array.isArray(data?.tags)
      ? data.tags.reduce((acc, tag, idx) => {
        if (idx === 0) return tag;
        return `${acc},${tag}`;
      }, '')
      : undefined;

    const context = this.composeContextData(data);

    return { ...data, context, name, tags, version };
  }

  private composeContextData(data?: LogData): LogDataContext | undefined {
    const logDataContext: LogDataContext = {};

    const traceID = this.context.getTraceID() || data?.trace_id;
    if (traceID) logDataContext.trace_id = traceID;

    const tenantID = this.context.getTenantIDUnsafe();
    if (tenantID) logDataContext.tenant_id = tenantID;

    const userID = this.context.getUserIDUnsafe();
    if (userID) logDataContext.user_id = userID;

    const impersonatorID = this.context.getImpersonatorID();
    if (impersonatorID) logDataContext.impersonator_id = impersonatorID;

    if (Object.keys(logDataContext).length > 0) return logDataContext;

    return undefined;
  }

  profile(id: string) {
    if (this.logger.profile) this.logger.profile(id);
  }

  debug(message: string, data?: LogData, profile?: string) {
    if (data?.source && this.exclude.includes(data.source)) return;
    const augmentedData = this.augmentData(data);
    return this.logger.debug(message, augmentedData, profile);
  }

  info(message: string, data?: LogData, profile?: string) {
    if (data?.source && this.exclude.includes(data.source)) return;
    const augmentedData = this.augmentData(data);
    return this.logger.info(message, augmentedData, profile);
  }

  warn(message: string | Error, data?: LogData, profile?: string) {
    if (data?.source && this.exclude.includes(data.source)) return;
    const augmentedData = this.augmentData(data);
    return this.logger.warn(message, augmentedData, profile);
  }

  error(message: string | Error, data?: LogData, profile?: string) {
    if (data?.source && this.exclude.includes(data.source)) return;
    const augmentedData = this.augmentData(data);
    return this.logger.error(message, augmentedData, profile);
  }

  fatal(message: string | Error, data?: LogData, profile?: string) {
    if (data?.source && this.exclude.includes(data.source)) return;
    const augmentedData = this.augmentData(data);
    return this.logger.fatal(message, augmentedData, profile);
  }

  emergency(message: string | Error, data?: LogData, profile?: string) {
    if (data?.source && this.exclude.includes(data.source)) return;
    const augmentedData = this.augmentData(data);
    return this.logger.emergency(message, augmentedData, profile);
  }
}
