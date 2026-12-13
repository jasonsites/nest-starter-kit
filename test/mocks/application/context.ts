/**
 * @overview Mocks for the NestJS Application Context
 * https://docs.nestjs.com/fundamentals/execution-context#argumentshost-class
 */

import type { ArgumentsHost, ExecutionContext } from '@nestjs/common';
import { HttpStatus } from '@nestjs/common';
import type { Mock } from 'vitest';

const ArgumentsHost = (params: { httpContext: Mock }): ArgumentsHost => {
  const { httpContext } = params;

  return {
    getArgs: vi.fn(),
    getArgByIndex: vi.fn(),
    getType: vi.fn(),
    switchToHttp: httpContext,
    switchToRpc: vi.fn(),
    switchToWs: vi.fn(),
  };
};

const ExecutionContext = ({
  getClass,
  getHandler,
  httpContext,
}: {
  getClass: Mock;
  getHandler: Mock;
  httpContext: ReturnType<typeof HttpContext>;
}): ExecutionContext => ({
  ...ArgumentsHost({ httpContext }),
  getClass,
  getHandler,
});

const HttpContext = (request: Mock, response: Mock) =>
  vi.fn(() => ({
    getRequest: request,
    getResponse: response,
  }));

const Response = (status: Mock | undefined, statusCode: HttpStatus) =>
  vi.fn(() => ({ status, statusCode }));

// response.status(...).json(...)
const ResponseJson = () => vi.fn();

// response.status(...)
const ResponseStatus = (json: Mock) => vi.fn(() => ({ json }));

export const AppContext = {
  ArgumentsHost,
  ExecutionContext,
  HttpContext,
  Response,
  ResponseJson,
  ResponseStatus,
};
