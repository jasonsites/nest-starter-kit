import { z } from 'zod';

export const errorWithMessageSchema = z.strictObject({
  message: z.string(),
});

export const httpExceptionResponseSchema = z.strictObject({
  error: z.string().optional(),
  message: z.string(),
  statusCode: z.number(),
});

export type ErrorWithMessage = z.infer<typeof errorWithMessageSchema>;
export type HttpExceptionResponse = z.infer<typeof httpExceptionResponseSchema>;

function isErrorWithMessage(error: unknown): error is ErrorWithMessage {
  if (!error) return false;
  return typeof error === 'object' && 'message' in error;
}

export function getErrorMessage(error: unknown): string {
  if (isErrorWithMessage(error)) return error.message;
  return String(error);
}

export function outOfRangeError(min: number = 0, max: number = 100) {
  return { message: `Value must be greater than ${min} and less than ${max} (inclusive)` };
}
