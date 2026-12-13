import {
  ArgumentsHost,
  BadRequestException,
  ForbiddenException,
  HttpStatus,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as mock from 'test/mocks';

import { FriendlyExceptionFilter } from './exceptions';

describe('exceptions filter', () => {
  let filter: FriendlyExceptionFilter;

  let argumentsHost: ArgumentsHost;
  let httpContext: ReturnType<typeof mock.AppContext.HttpContext>;
  let response: ReturnType<typeof mock.AppContext.Response>;
  let responseJson: ReturnType<typeof mock.AppContext.ResponseJson>;
  let responseStatus: ReturnType<typeof mock.AppContext.ResponseStatus>;

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FriendlyExceptionFilter,
      ],
    }).compile();

    filter = module.get<FriendlyExceptionFilter>(FriendlyExceptionFilter);

    responseJson = mock.AppContext.ResponseJson();
    responseStatus = mock.AppContext.ResponseStatus(responseJson);
    response = mock.AppContext.Response(responseStatus, HttpStatus.I_AM_A_TEAPOT);
    httpContext = mock.AppContext.HttpContext(vi.fn(), response);
    argumentsHost = mock.AppContext.ArgumentsHost({ httpContext });
  });

  describe('standard errors', () => {
    it('ends an already-started response without rewriting status, headers or body', () => {
      const end = vi.fn();
      response.mockReturnValue(Object.assign(response(), { headersSent: true, end }));
      filter.catch(new Error('stream failure'), argumentsHost);
      expect(end).toHaveBeenCalledTimes(1);
      expect(responseStatus).not.toHaveBeenCalled();
      expect(responseJson).not.toHaveBeenCalled();
    });

    it('keeps internal exception details and causes in error logs, not the response', () => {
      const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
      const cause = new Error('private database diagnostic');
      const exception = new InternalServerErrorException('private message', { cause });
      filter.catch(exception, argumentsHost);
      expect(log).toHaveBeenCalledWith(cause);
      expect(log).toHaveBeenCalledWith(exception);
      expect(JSON.stringify(responseJson.mock.calls)).not.toContain('private');
      vi.restoreAllMocks();
    });

    it('logs expected client errors at warn rather than error', () => {
      const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
      const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
      const exception = new ForbiddenException('unauthorized', { cause: 'denied' });
      filter.catch(exception, argumentsHost);
      expect(warn).toHaveBeenCalledWith('denied');
      expect(warn).toHaveBeenCalledWith(exception);
      expect(error).not.toHaveBeenCalled();
      vi.restoreAllMocks();
    });

    it('uncaught exception', () => {
      filter.catch(new Error(), argumentsHost);
      expect(httpContext).toHaveBeenCalledTimes(1);
      expect(response).toHaveBeenCalledTimes(1);
      expect(responseStatus).toHaveBeenCalledTimes(1);
      expect(responseStatus).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
      expect(responseJson).toHaveBeenCalledTimes(1);
      expect(responseJson).toHaveBeenCalledWith({
        errors: [
          {
            title: 'InternalServerError',
            detail: 'internal server error',
          },
        ],
      });
    });
  });

  describe('http exceptions', () => {
    it('bad request exception', () => {
      filter.catch(
        new BadRequestException([
          {
            detail: 'field1 is required',
            source: { pointer: '/path/to/field1' },
          },
          {
            detail: 'field2 is required',
            source: { pointer: '/path/to/field2' },
          },
        ]),
        argumentsHost,
      );
      expect(httpContext).toHaveBeenCalledTimes(1);
      expect(response).toHaveBeenCalledTimes(1);
      expect(responseStatus).toHaveBeenCalledTimes(1);
      expect(responseStatus).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
      expect(responseJson).toHaveBeenCalledTimes(1);
      expect(responseJson).toHaveBeenCalledWith({
        errors: [
          {
            title: 'ValidationError',
            detail: 'field1 is required',
            source: { pointer: '/path/to/field1' },
          },
          {
            title: 'ValidationError',
            detail: 'field2 is required',
            source: { pointer: '/path/to/field2' },
          },
        ],
      });
    });

    it('forbidden exception', () => {
      filter.catch(
        new ForbiddenException('forbidden', {
          cause: 'underlying error',
        }),
        argumentsHost,
      );
      expect(httpContext).toHaveBeenCalledTimes(1);
      expect(response).toHaveBeenCalledTimes(1);
      expect(responseStatus).toHaveBeenCalledTimes(1);
      expect(responseStatus).toHaveBeenCalledWith(HttpStatus.FORBIDDEN);
      expect(responseJson).toHaveBeenCalledTimes(1);
      expect(responseJson).toHaveBeenCalledWith({
        errors: [
          {
            title: 'ForbiddenError',
            detail: 'forbidden',
          },
        ],
      });
    });

    it('not found exception', () => {
      filter.catch(
        new NotFoundException('not found', {
          cause: 'underlying error',
        }),
        argumentsHost,
      );
      expect(httpContext).toHaveBeenCalledTimes(1);
      expect(response).toHaveBeenCalledTimes(1);
      expect(responseStatus).toHaveBeenCalledTimes(1);
      expect(responseStatus).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);
      expect(responseJson).toHaveBeenCalledTimes(1);
      expect(responseJson).toHaveBeenCalledWith({
        errors: [
          {
            title: 'NotFoundError',
            detail: 'not found',
          },
        ],
      });
    });

    it('internal server exception', () => {
      filter.catch(
        new InternalServerErrorException('internal server error', {
          cause: 'underlying error',
        }),
        argumentsHost,
      );
      expect(httpContext).toHaveBeenCalledTimes(1);
      expect(response).toHaveBeenCalledTimes(1);
      expect(responseStatus).toHaveBeenCalledTimes(1);
      expect(responseStatus).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
      expect(responseJson).toHaveBeenCalledTimes(1);
      expect(responseJson).toHaveBeenCalledWith({
        errors: [
          {
            title: 'InternalServerError',
            detail: 'internal server error',
          },
        ],
      });
    });

    it('unauthorized exception', () => {
      filter.catch(
        new UnauthorizedException('unauthorized', {
          cause: 'underlying error',
        }),
        argumentsHost,
      );
      expect(httpContext).toHaveBeenCalledTimes(1);
      expect(response).toHaveBeenCalledTimes(1);
      expect(responseStatus).toHaveBeenCalledTimes(1);
      expect(responseStatus).toHaveBeenCalledWith(HttpStatus.UNAUTHORIZED);
      expect(responseJson).toHaveBeenCalledTimes(1);
      expect(responseJson).toHaveBeenCalledWith({
        errors: [
          {
            title: 'UnauthorizedError',
            detail: 'unauthorized',
          },
        ],
      });
    });
  });
});
