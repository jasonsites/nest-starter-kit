import type { SchemaObject } from 'openapi3-ts/oas31';
import { z } from 'zod';

/** Describe admitted JSON inputs without running output transforms. */
export function generateSchema(schema: z.ZodType): SchemaObject {
  const result = z.toJSONSchema(schema, {
    io: 'input',
    target: 'draft-2020-12',
    cycles: 'throw',
    reused: 'inline',
    unrepresentable: ({ zodSchema, path, message }) => {
      // Undefined can be omitted, but cannot be supplied as a JSON value.
      if (zodSchema instanceof z.ZodUndefined) return { not: {} };
      throw new Error(`${message} at $${path.map((part) => `.${part}`).join('')}`);
    },
    override: ({ zodSchema, path }) => {
      if (zodSchema instanceof z.ZodPromise) {
        throw new Error(`Promise cannot be represented as JSON input at ${path.join('.')}`);
      }
    },
  });
  // Native metadata IDs produce document-root #/$defs refs. Those refs would
  // become invalid when embedded in components; final DTO classes own names here.
  if (result.$defs) throw new Error('Native schema IDs/$defs are unsupported; use registered DTO classes for component names');
  delete result.$schema;
  return result as SchemaObject;
}
