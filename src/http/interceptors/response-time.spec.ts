import { ExecutionContext } from '@nestjs/common';
import type { Response } from 'express';
import { createResponse } from 'node-mocks-http';
import { EMPTY, lastValueFrom, of, throwError } from 'rxjs';

import { ResponseTimeInterceptor } from './response-time';
import { HEADER } from '../constants';

describe('interceptor.response-time', () => {
  const interceptor = new ResponseTimeInterceptor();
  let response: Response;
  let context: ExecutionContext;

  beforeEach(() => {
    response = createResponse();
    context = {
      switchToHttp: () => ({ getResponse: () => response }),
    } as ExecutionContext;
  });

  it('sets timing on success without changing the value', async () => {
    const result = await lastValueFrom(interceptor.intercept(context, { handle: () => of('ok') }));
    expect(result).toBe('ok');
    expect(response.get(HEADER.responseTime)).toMatch(/^\d+ms$/);
  });

  it('sets timing on errors and preserves the original exception', async () => {
    const error = new Error('original');
    await expect(lastValueFrom(interceptor.intercept(context, {
      handle: () => throwError(() => error),
    }))).rejects.toBe(error);
    expect(response.get(HEADER.responseTime)).toMatch(/^\d+ms$/);
  });

  it('sets timing on an empty completion', async () => {
    await lastValueFrom(interceptor.intercept(context, { handle: () => EMPTY }), { defaultValue: undefined });
    expect(response.get(HEADER.responseTime)).toMatch(/^\d+ms$/);
  });

  it.each(['success', 'error'] as const)('does not set headers after a %s response has started', async (mode) => {
    Object.defineProperty(response, 'headersSent', { value: true });
    const set = vi.spyOn(response, 'set');
    const error = new Error('stream failed');
    const result = lastValueFrom(interceptor.intercept(context, {
      handle: () => mode === 'success' ? of('ok') : throwError(() => error),
    }));
    if (mode === 'error') await expect(result).rejects.toBe(error);
    else await expect(result).resolves.toBe('ok');
    expect(set).not.toHaveBeenCalled();
  });
});
