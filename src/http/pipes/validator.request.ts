import { BadRequestException, Injectable, InternalServerErrorException, PipeTransform } from '@nestjs/common';
import { z } from 'zod';

@Injectable()
export class RequestValidator<T = unknown, R = T> implements PipeTransform<unknown, T | R> {
  constructor(private readonly schema: z.ZodType<T>, readonly transformer?: (value: T) => R) {
    this.transformer = transformer;
  }

  transform(value: unknown): T | R {
    try {
      const parsed = this.schema.parse(value);
      return this.transformer ? this.transformer(parsed) : parsed;
    } catch (err) {
      if (err instanceof z.ZodError) {
        const errorObjects = err.issues.map((d: z.ZodIssue) => ({
          detail: d.message,
          source: { pointer: `/${d.path.map((segment) => String(segment).replace(/~/g, '~0').replace(/\//g, '~1')).join('/')}` },
        }));
        throw new BadRequestException(errorObjects);
      }
      throw new InternalServerErrorException(undefined, { cause: err });
    }
  }
}
