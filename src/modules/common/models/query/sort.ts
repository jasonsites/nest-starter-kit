import { z } from 'zod';

export const sort = sortCollection();

/**
 * Common sort query schema collection
 * @private
 */
function sortCollection() {
  const orderOptionsSchema = z.enum(['asc', 'desc']).optional().meta({
    description: 'Sort order (asc, desc)',
    examples: ['desc'],
  });

  const entrySchema = z.record(z.string(), orderOptionsSchema);

  const entryBaseSchema = z.strictObject({
    created_on: orderOptionsSchema,
    modified_on: orderOptionsSchema,
  });

  const querySchema = z.array(entrySchema).meta({
    description: 'Sort query',
    examples: [[{ modified_on: 'desc' }]],
  });

  const refinement = {
    message: 'Expected \'asc\' | \'desc\', received array',
    validator: (query: z.infer<typeof querySchema>) => {
      const seen = new Set();
      for (const entry of query) {
        for (const key in entry) {
          if (seen.has(key)) return false;
          seen.add(key);
        }
      }
      return true;
    },
  };

  const defaultSchema = z.array(entryBaseSchema)
    .refine(refinement.validator, { message: refinement.message })
    .default([{ modified_on: 'desc' }]);

  return {
    defaultSchema,
    entryBaseSchema,
    entrySchema,
    orderOptionsSchema,
    querySchema,
    refinement,
  };
}
