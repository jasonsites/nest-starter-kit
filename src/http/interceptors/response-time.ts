import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { Response } from 'express';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

import { HEADER } from '../constants';

@Injectable()
export class ResponseTimeInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const start = Date.now();
    const response = context.switchToHttp().getResponse<Response>();
    const setTiming = () => {
      if (!response.headersSent) {
        response.set({ [HEADER.responseTime]: `${Date.now() - start}ms` });
      }
    };

    return next.handle().pipe(
      tap({ next: setTiming, error: setTiming, complete: setTiming }),
    );
  }
}
