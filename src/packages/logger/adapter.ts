import { ConsoleLogger, LoggerService } from '@nestjs/common';

import { ContextLogger, LogData } from './interfaces';

/**
 * ContextLoggerAdapter adapts a ContextLogger implementation (i.e. ContextLoggerService)
 * to the NestJS LoggerService interface. Each of the arguments passed to the logger methods
 * are initially composed here into a LogData object, which is then passed to the ContextLogger.
 */
export class ContextLoggerAdapter extends ConsoleLogger implements LoggerService {
  context: string = '';

  constructor(private logger: ContextLogger) {
    super();
  }

  /**
   * Compose log data from the optional parameters passed to the logger methods.
   * If a `callback` function is passed as the `message` argument to a `debug` or `verbose` call,
   * it is assigned to the `callback` property of the LogData object.
   * If an object is passed as an optional parameter, it is merged into the LogData object.
   * All other data types passed as optional parameters are ignored.
   */
  private composeLogData(params: { callback?: () => any, optionalParams: any[] }): LogData {
    const { callback, optionalParams } = params;

    const lastIdx = optionalParams.length - 1;
    return optionalParams.reduce((data, param, idx) => {
      if (param instanceof Object) Object.assign(data, param);
      else if (idx === lastIdx) Object.assign(data, { source: param });
      return data;
    }, { callback });
  }

  setContext(context: string) {
    this.context = context;
  }

  log(message: any, ...optionalParams: any[]) {
    const data = this.composeLogData({ optionalParams });
    return this.logger.info(message, data);
  }

  error(message: any, ...optionalParams: any[]) {
    const data = this.composeLogData({ optionalParams });
    return this.logger.error(message, data);
  }

  warn(message: any, ...optionalParams: any[]) {
    const data = this.composeLogData({ optionalParams });
    return this.logger.warn(message, data);
  }

  debug(message: any, ...optionalParams: any[]) {
    if (typeof message === 'function') {
      const data = this.composeLogData({ callback: message, optionalParams });
      return this.logger.debug('', data);
    }
    const data = this.composeLogData({ optionalParams });
    return this.logger.debug(message, data);
  }

  verbose(message: any, ...optionalParams: any[]) {
    return this.debug(message, ...optionalParams);
  }
}
