import { strict as assert } from 'node:assert';

import { BadRequestException } from '@nestjs/common';
import { HttpExceptionResponse } from 'src/modules/common';
import { z } from 'zod';

import { RequestValidator } from './validator.request';

describe('validator.request', () => {
  const schema = z.strictObject({
    data: z.strictObject({
      type: z.literal('test'),
      attributes: z.strictObject({
        name: z.string(),
      }),
    }),
  });

  const validator: RequestValidator<any, any> = new RequestValidator(schema);

  describe('failure states', () => {
    it('should fail on invalid data - single issue', () => {
      expect.assertions(3);
      const data = {
        data: {
          type: 'invalid',
          attributes: {
            name: 'test',
          },
        },
      };

      try {
        validator.transform(data);
      } catch (err) {
        assert(err instanceof BadRequestException);
        const response = <HttpExceptionResponse>err.getResponse();
        expect(response.error).toEqual('Bad Request');
        expect(response.message).toEqual([{
          detail: 'Invalid input: expected "test"',
          source: { pointer: '/data/type' },
        }]);
        expect(response.statusCode).toEqual(400);
      }
    });

    it('should fail on invalid data - multiple issues', () => {
      expect.assertions(3);
      const data = {
        data: {
          type: 'invalid',
          attributes: {
            name: 'test',
            invalid: true,
          },
        },
      };

      try {
        validator.transform(data);
      } catch (err) {
        assert(err instanceof BadRequestException);
        const response = <HttpExceptionResponse>err.getResponse();
        expect(response.error).toEqual('Bad Request');
        expect(response.message).toEqual([{
          detail: 'Invalid input: expected "test"',
          source: { pointer: '/data/type' },
        }, {
          detail: 'Unrecognized key: "invalid"',
          source: { pointer: '/data/attributes' },
        }]);
        expect(response.statusCode).toEqual(400);
      }
    });
  });

  describe('success states', () => {
    it('should pass on valid data', () => {
      const data = {
        data: {
          type: 'test',
          attributes: {
            name: 'test',
          },
        },
      };
      expect(validator.transform(data)).toEqual(data);
    });
  });

  it('escapes JSON Pointer segments including array indices', () => {
    const validator = new RequestValidator(z.object({ 'a/b~c': z.array(z.string()) }));
    expect.assertions(1);
    try {
      validator.transform({ 'a/b~c': [42] });
    } catch (error) {
      expect((error as BadRequestException).getResponse()).toMatchObject({
        statusCode: 400,
        message: [{ source: { pointer: '/a~1b~0c/0' } }],
      });
    }
  });

  it('does not wrap unexpected parsing/transformer failures as validation errors', () => {
    const validator = new RequestValidator(z.string(), () => { throw new Error('unexpected'); });
    expect(() => validator.transform('valid')).toThrow('Internal Server Error');
  });

  it('passes parsed/coerced output to an explicit transformer', () => {
    const validator = new RequestValidator(z.object({ count: z.coerce.number() }), ({ count }) => count + 1);
    expect(validator.transform({ count: '2' })).toBe(3);
  });
});
