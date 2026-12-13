import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

import { ErrorResponseData, errorMap } from './interfaces';

@Catch()
export class FriendlyExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(FriendlyExceptionFilter.name);

  catch(exception: Error, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    this.logException(exception);
    const { status, errorResponse } = exception instanceof HttpException
      ? this.formatHttpException(exception)
      : this.formatInternalException();

    if (response.headersSent) {
      response.end();
      return;
    }

    response.status(status).json(errorResponse);
  }

  private errorData(status: HttpStatus) {
    return errorMap[status as keyof typeof errorMap] || { title: 'UnknownError' };
  }

  private formatHttpException(exception: HttpException): ErrorResponseData {
    const status = exception.getStatus();

    // internal server error
    if (status === HttpStatus.INTERNAL_SERVER_ERROR) {
      return this.formatInternalException();
    }

    const title = this.errorData(status).title;
    const message = typeof exception === 'object'
      ? (exception.getResponse() as { message: string }).message
      : exception;

    // validation errors (preformatted in validation pipe)
    if (status === HttpStatus.BAD_REQUEST && Array.isArray(message)) {
      const errors = message.map((err) => ({ title, ...err }));
      return { status, errorResponse: { errors } };
    }

    const detail = message ? message : exception.message;
    const errorResponse = { errors: [{ title, detail }] };

    return { status, errorResponse };
  }

  private formatInternalException() {
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      errorResponse: {
        errors: [
          {
            title: this.errorData(HttpStatus.INTERNAL_SERVER_ERROR).title,
            detail: 'internal server error',
          },
        ],
      },
    };
  }

  private logException(exception: Error) {
    const log = exception instanceof HttpException && exception.getStatus() < 500
      ? this.logger.warn.bind(this.logger)
      : this.logger.error.bind(this.logger);
    if (exception.cause) log(exception.cause);
    log(exception);
  }
}
