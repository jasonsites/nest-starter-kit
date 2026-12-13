import { ContextService } from 'src/packages/context';
import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { uuidv7 } from 'uuidv7';
import { z } from 'zod';

import { HEADER } from '../constants';

@Injectable()
export class ObservabilityMiddleware implements NestMiddleware {
  constructor(private readonly context: ContextService) { }

  use(req: Request, res: Response, next: NextFunction) {
    const traceId = z.guid().safeParse(req.get(HEADER.requestId)).data ?? uuidv7();
    this.context.setTraceId(traceId);
    res.set(HEADER.requestId, traceId);
    const key = req.get('idempotency-key');
    if (key) this.context.setIdempotencyKey(key);

    next();
  }
}
