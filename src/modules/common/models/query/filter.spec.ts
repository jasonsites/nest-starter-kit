import { z } from 'zod';

import { filter } from './filter';

describe('reusable filter admission', () => {
  const number = filter.composeSchema.NUMBER({ schema: z.coerce.number().int() });
  const nullable = filter.composeSchema.NUMBER_NULLABLE({ schema: z.coerce.number().int() });
  const string = filter.composeSchema.STRING({ schema: z.string().nullable() });

  it.each(['eq', 'neq'])('admits actual and wire null only for nullable %s', (op) => {
    expect(nullable.parse({ [op]: null })).toEqual({ [op]: null });
    expect(nullable.parse({ [op]: 'null' })).toEqual({ [op]: null });
    expect(nullable.parse({ [op]: '12' })).toEqual({ [op]: 12 });
    expect(number.safeParse({ [op]: null }).success).toBe(false);
    expect(number.safeParse({ [op]: 'null' }).success).toBe(false);
    expect(string.parse({ [op]: null })).toEqual({ [op]: null });
    // A nullable string still treats the literal text "null" as text.
    expect(string.parse({ [op]: 'null' })).toEqual({ [op]: 'null' });
  });

  it.each(['gt', 'gte', 'lt', 'lte'])('rejects null ranges, including before number coercion: %s', (op) => {
    for (const schema of [number, nullable]) {
      for (const value of [null, 'null', Infinity, 'no', '1.5']) {
        expect(schema.safeParse({ [op]: value }).success).toBe(false);
      }
      expect(schema.parse({ [op]: '0' })).toEqual({ [op]: 0 });
    }
  });

  it('keeps nullable NUMBER callers compatible while disallowing null ranges', () => {
    const schema = filter.composeSchema.NUMBER({ schema: z.number().nullable() });
    expect(schema.parse({ eq: null })).toEqual({ eq: null });
    expect(schema.safeParse({ gt: null }).success).toBe(false);
  });

  it.each(['in', 'nin', 'ilike', 'nilike'])('rejects null for non-equality string operator %s', (op) => {
    expect(string.safeParse({ [op]: null }).success).toBe(false);
  });

  it.each(['in', 'nin'])('normalizes %s without splitting commas or accepting invalid members', (op) => {
    expect(string.parse({ [op]: 'a,b' })).toEqual({ [op]: ['a,b'] });
    expect(string.parse({ [op]: ['a', 'b'] })).toEqual({ [op]: ['a', 'b'] });
    expect(string.parse({ [op]: '' })).toEqual({ [op]: [''] });
    for (const value of [[], ['a', null], ['a', 1], [['a']]]) {
      expect(string.safeParse({ [op]: value }).success).toBe(false);
    }
  });

  it('validates every UUID membership value using the supplied schema', () => {
    const uuid = filter.composeSchema.UUID({ schema: z.guid() });
    const a = '00000000-0000-0000-0000-000000000001';
    const b = '00000000-0000-0000-0000-000000000002';
    expect(uuid.parse({ in: a })).toEqual({ in: [a] });
    expect(uuid.parse({ nin: [a, b] })).toEqual({ nin: [a, b] });
    expect(uuid.safeParse({ in: `${a},${b}` }).success).toBe(false);
    expect(uuid.safeParse({ in: [a, 'invalid'] }).success).toBe(false);
  });

  it('retains omission and strict operators', () => {
    expect(nullable.parse(undefined)).toBeUndefined();
    expect(nullable.parse({})).toEqual({});
    expect(nullable.safeParse({ nexists: true }).success).toBe(false);
    expect(string.safeParse({ eq: ['a'] }).success).toBe(false);
  });

  it('retains native transformed-string schema support', () => {
    const schema = filter.composeSchema.STRING({ schema: z.string().transform((value) => value.toUpperCase()) });
    expect(schema.parse({ eq: 'dune', in: ['a,b', 'c'] })).toEqual({ eq: 'DUNE', in: ['A,B', 'C'] });
  });
});
