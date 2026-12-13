import { ContextService } from 'src/packages/context';
import { Test, TestingModule } from '@nestjs/testing';
import type { Request, Response } from 'express';
import { createRequest, createResponse } from 'node-mocks-http';
import { ContextDataFx } from 'test/fixtures';
import * as mock from 'test/mocks';
import { uuidv7 } from 'uuidv7';

import { ObservabilityMiddleware } from './observability';
import { HEADER } from '../constants';

describe('middleware.observability', () => {
  let middleware: ObservabilityMiddleware;
  let res: Partial<Response>;

  const context = new ContextDataFx().build();
  const ctx = new mock.ContextService(context);
  const next = vi.fn();

  beforeEach(async () => {
    vi.clearAllMocks();

    const tm: TestingModule = await Test.createTestingModule({
      providers: [ContextService, ObservabilityMiddleware],
    })
      .overrideProvider(ContextService).useValue(ctx)
      .compile();

    middleware = tm.get<ObservabilityMiddleware>(ObservabilityMiddleware);
    res = createResponse() as Response;
  });

  describe('success states', () => {
    it('should set context with generated uuid on missing request ID', () => {
      const req = createRequest() as Request;

      middleware.use(req, <Response>res, next);
      expect(ctx.setTraceId).toHaveBeenCalledTimes(1);
      expect(next).toHaveBeenCalled();
    });

    it('should set context with given request ID', () => {
      const req = createRequest() as Request;
      const traceId = uuidv7();
      req.headers[HEADER.requestId] = traceId;

      middleware.use(req, <Response>res, next);
      expect(ctx.setTraceId).toHaveBeenCalledWith(traceId);
      expect(next).toHaveBeenCalled();
    });
  });
});
