import { ContextService } from 'src/packages/context';
import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

import { HEADER } from '../constants';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger(LoggerMiddleware.name);

  constructor(private readonly context: ContextService) { }

  use(req: Request, res: Response, next: NextFunction) {
    const { ip, method } = req;
    const path = req.originalUrl.split('?')[0];
    const trace_id = this.context.getTraceId();
    // Never record credentials, headers, query strings or request bodies.
    const request = { method, path, ip };

    this.logger.log('request', {
      http: { trace_id, request },
    });

    res.on('finish', () => {
      const response_time = res.get(HEADER.responseTime);
      const status = res.statusCode;

      const log = status >= 500
        ? this.logger.error.bind(this.logger)
        : status >= 400
          ? this.logger.warn.bind(this.logger)
          : this.logger.log.bind(this.logger);
      log('response', {
        http: {
          trace_id,
          request,
          response: { status, response_time },
        },
      });
    });

    next();
  }
}
