import * as winston from 'winston';

import { ContextLoggerModuleOptions, LogData, LogLevel } from '../interfaces';

enum LogColor {
  red = '\x1b[31m',
  green = '\x1b[32m',
  yellow = '\x1b[33m',
  blue = '\x1b[34m',
  magenta = '\x1b[35m',
  cyan = '\x1b[36m',
  pink = '\x1b[38;5;206m',
}

const DEFAULT_STYLED_KEYS: string[] = [];

export class WinstonConsoleTransport {
  static create(options: ContextLoggerModuleOptions) {
    const styledKeys = options.logger?.styledKeys || DEFAULT_STYLED_KEYS;

    const format = options.logger?.format === 'styled'
      ? this.formatStyled(styledKeys)
      : this.formatJSON();

    return new winston.transports.Console({ format });
  }

  private static colorize(color: LogColor, message: string): string {
    return `${color}${message}\x1b[0m`;
  }

  private static formatStyled(styledKeys: string[]): winston.Logform.Format {
    const { format: { printf } } = winston;

    return printf((info: winston.Logform.TransformableInfo): string => {
      const dynamicColor = this.levelColor(info.level as LogLevel);

      const prefix = `${this.colorize(dynamicColor, '[app]')} `;
      const level = `${this.colorize(dynamicColor, info.level.toUpperCase())}\t`;
      const timestamp = `${info.timestamp} `;
      const name = info.name ? `${this.colorize(LogColor.magenta, <string>info.name)} ` : '';
      const version = info.version ? `${this.colorize(LogColor.blue, <string>info.version)} ` : '';
      const trace = (info.context as LogData['context'])?.trace_id;
      const traceID = trace ? `${this.colorize(LogColor.yellow, trace)} ` : '';
      const tags = info.tags ? `${this.colorize(LogColor.pink, <string>info.tags)} ` : '';
      const source = info.source ? `${this.colorize(LogColor.cyan, `[${info.source}]`)} ` : '';
      const message = this.colorize(dynamicColor, `${info.message}`);
      const error = info.error as Error | undefined;
      const stack = error?.stack ? `\n${this.colorize(dynamicColor, error.stack)}` : '';

      const logData = info.data as LogData | undefined;
      const formattedData = styledKeys.reduce((memo, key) => {
        if (key === 'context' && info?.context) memo[key] = info.context;
        else if (key === 'http' && info?.http) memo[key] = info.http;
        else if (logData && logData[key]) memo[key] = logData[key];
        return memo;
      }, {} as { [x: string]: any });
      const data = Object.keys(formattedData).length > 0 ? `\n${JSON.stringify(formattedData, null, 2)}` : '';

      return `${prefix}${level}${timestamp}${name}${version}${traceID}${tags}${source}${message}${stack}${data}`;
    });
  }

  private static formatJSON(): winston.Logform.Format {
    return winston.format.json();
  }

  private static levelColor(level: LogLevel): LogColor {
    switch (level) {
      case LogLevel.Debug: return LogColor.blue;
      case LogLevel.Info: return LogColor.green;
      case LogLevel.Warn: return LogColor.yellow;
      case LogLevel.Error: return LogColor.red;
      case LogLevel.Fatal: return LogColor.magenta;
      case LogLevel.Emergency: return LogColor.pink;
      default: return LogColor.cyan;
    }
  }
}
