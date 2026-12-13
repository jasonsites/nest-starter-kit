import { HttpStatus } from '@nestjs/common';
import { z } from 'zod';

export const errorObjectSchema = z.strictObject({
  title: z.string(),
  detail: z.string(),
  source: z.union([
    z.object({ header: z.string().optional() }),
    z.object({ parameter: z.string().optional() }),
    z.object({ pointer: z.string().optional() }),
  ]).optional(),
});

export type ErrorObject = z.infer<typeof errorObjectSchema>;

export const errorResponseSchema = z.strictObject({
  errors: z.array(errorObjectSchema),
});

export type ErrorResponse = z.infer<typeof errorResponseSchema>;

export const errorResponseDataSchema = z.strictObject({
  errorResponse: errorResponseSchema,
  status: z.number(),
});

export type ErrorResponseData = z.infer<typeof errorResponseDataSchema>;

export const errorMap = {
  [HttpStatus.BAD_GATEWAY]: { title: 'BadGatewayError' },
  [HttpStatus.BAD_REQUEST]: { title: 'ValidationError' },
  [HttpStatus.CONFLICT]: { title: 'ConflictError' },
  [HttpStatus.FORBIDDEN]: { title: 'ForbiddenError' },
  [HttpStatus.GATEWAY_TIMEOUT]: { title: 'GatewayTimeoutError' },
  [HttpStatus.GONE]: { title: 'GoneError' },
  [HttpStatus.HTTP_VERSION_NOT_SUPPORTED]: {
    title: 'HttpVersionNotSupportedError',
  },
  [HttpStatus.INTERNAL_SERVER_ERROR]: { title: 'InternalServerError' },
  [HttpStatus.I_AM_A_TEAPOT]: { title: 'ImATeapotError' },
  [HttpStatus.METHOD_NOT_ALLOWED]: { title: 'MethodNotAllowedError' },
  [HttpStatus.NOT_ACCEPTABLE]: { title: 'NotAcceptableError' },
  [HttpStatus.NOT_FOUND]: { title: 'NotFoundError' },
  [HttpStatus.NOT_IMPLEMENTED]: { title: 'NotImplementedError' },
  [HttpStatus.PAYLOAD_TOO_LARGE]: { title: 'PayloadTooLargeError' },
  [HttpStatus.PRECONDITION_FAILED]: { title: 'PreconditionFailedError' },
  [HttpStatus.REQUEST_TIMEOUT]: { title: 'RequestTimeoutError' },
  [HttpStatus.SERVICE_UNAVAILABLE]: { title: 'ServiceUnavailableError' },
  [HttpStatus.UNAUTHORIZED]: { title: 'UnauthorizedError' },
  [HttpStatus.UNPROCESSABLE_ENTITY]: { title: 'UnprocessableEntityError' },
  [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: { title: 'UnsupportedMediaTypeError' },
};
