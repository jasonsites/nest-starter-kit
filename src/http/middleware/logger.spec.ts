import { ContextService } from 'src/packages/context';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { Request, Response } from 'express';
import { createRequest, createResponse } from 'node-mocks-http';
import { ContextDataFx } from 'test/fixtures';
import * as mock from 'test/mocks';

import { LoggerMiddleware } from './logger';
import { HEADER } from '../constants';

describe('middleware.logger', () => {
  let middleware: LoggerMiddleware;
  let res: Partial<Response>;

  const context = new ContextDataFx().build();
  const ctx = new mock.ContextService(context);
  const next = vi.fn();

  beforeEach(async () => {
    vi.clearAllMocks();

    const tm: TestingModule = await Test.createTestingModule({
      providers: [LoggerMiddleware, ContextService],
    })
      .overrideProvider(ContextService).useValue(ctx)
      .compile();

    middleware = tm.get<LoggerMiddleware>(LoggerMiddleware);
    res = createResponse() as Response;
    res.on = vi.fn();
  });

  it('should be defined', () => {
    expect(middleware).toBeDefined();
  });

  it('should log request and response objects', () => {
    const req = createRequest() as Request;
    middleware.use(req, <Response>res, next);
    expect(ctx.getTraceId).toHaveBeenCalled();
    expect(next).toHaveBeenCalled();
    expect(res.on).toHaveBeenCalled();
  });

  it.each([
    [200, 'log'], [201, 'log'], [204, 'log'], [302, 'log'],
    [400, 'warn'], [401, 'warn'], [403, 'warn'], [500, 'error'], [503, 'error'],
  ] as const)('logs status %s at %s with nested metadata and no headers', (status, level) => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const req = createRequest({
      method: 'GET', originalUrl: '/books?key=secret',
      headers: { cookie: 'session-secret' },
    }) as Request;
    const response = createResponse() as Response;
    response.statusCode = status;
    response.set(HEADER.responseTime, '12ms');
    let finish: () => void = () => undefined;
    vi.spyOn(response, 'on').mockImplementation((event, callback) => {
      if (event === 'finish') finish = callback;
      return response;
    });
    middleware.use(req, response, next);
    finish();
    expect(log).toHaveBeenCalledWith('request', expect.objectContaining({
      http: expect.objectContaining({ request: expect.objectContaining({ method: 'GET', path: '/books' }) }),
    }));
    const spy = { log, warn, error }[level];
    expect(spy).toHaveBeenCalledWith('response', {
      http: {
        trace_id: context.traceId,
        request: expect.objectContaining({ method: 'GET', path: '/books' }),
        response: { status, response_time: '12ms' },
      },
    });
    const output = JSON.stringify([log.mock.calls, warn.mock.calls, error.mock.calls]);
    expect(output).not.toContain('secret');
    expect(output).not.toContain('cookie');
    vi.restoreAllMocks();
  });
});
