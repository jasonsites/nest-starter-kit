import { z } from 'zod';

import { generateSchema } from './schema';

describe('native OpenAPI 3.1 conversion', () => {
  it('documents input transforms without executing them', () => {
    const transform = vi.fn((value: string) => value.length);
    expect(generateSchema(z.strictObject({ value: z.string().transform(transform) }))).toEqual({
      type: 'object', properties: { value: { type: 'string' } }, required: ['value'], additionalProperties: false,
    });
    expect(transform).not.toHaveBeenCalled();
  });

  it('preserves native nullability, literals, metadata, records and optional defaults', () => {
    const schema = generateSchema(z.strictObject({
      title: z.string().nullable().meta({ description: 'Title', examples: ['book', null] }),
      type: z.literal('book'),
      labels: z.record(z.string(), z.string()),
      page: z.number().default(20),
    }));
    expect(schema).toMatchObject({
      properties: {
        title: { type: ['string', 'null'], description: 'Title', examples: ['book', null] },
        type: { type: 'string', const: 'book' },
        labels: { type: 'object', additionalProperties: { type: 'string' } },
        page: { type: 'number', default: 20 },
      },
      required: ['title', 'type', 'labels'],
    });
    expect(schema).not.toHaveProperty('$schema');
  });

  it('keeps metadata on its owning schema rather than propagating wrapper annotations backwards', () => {
    const base = z.string().meta({ description: 'Base' });
    const optional = base.optional().meta({ description: 'Optional' });
    expect(generateSchema(base).description).toBe('Base');
    expect(generateSchema(optional).description).toBe('Optional');
  });

  it.each([
    z.date(), z.bigint(), z.symbol(), z.function(), z.map(z.string(), z.string()),
    z.set(z.string()), z.promise(z.string()), z.transform((value) => value),
  ])('rejects unsupported JSON inputs instead of emitting any', (schema) => {
    expect(() => generateSchema(z.object({ nested: schema }))).toThrow();
  });

  it('represents undefined-only fields as impossible values, allowing only omission', () => {
    expect(generateSchema(z.object({ omitted: z.undefined().optional() }))).toEqual({
      type: 'object', properties: { omitted: { not: {} } },
    });
  });

  it('rejects cycles and inlines reused nonrecursive schemas', () => {
    const recursive: z.ZodType = z.lazy(() => z.object({ child: recursive }));
    expect(() => generateSchema(recursive)).toThrow();
    const shared = z.object({ value: z.string() });
    const schema = generateSchema(z.object({ first: shared, second: shared }));
    expect(schema.properties?.first).toEqual(schema.properties?.second);
    expect(JSON.stringify(schema)).not.toContain('$ref');
  });

  it('rejects metadata IDs instead of publishing mislocated native definition references', () => {
    const shared = z.object({ value: z.string() }).meta({ id: 'SchemaSpecShared' });
    expect(() => generateSchema(z.object({ first: shared, second: shared }))).toThrow('IDs/$defs are unsupported');
    expect(() => generateSchema(shared)).toThrow('IDs/$defs are unsupported');
  });
});
