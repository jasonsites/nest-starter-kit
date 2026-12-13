import { z } from 'zod';

export const page = pageCollection();

/**
 * Common page query schema collection
 * @private
 */
export function pageCollection() {
  const defaultSchema = z.strictObject({
    limit: z.coerce.number().min(1).max(100).default(20),
    offset: z.coerce.number().min(0).max(1e9).default(0),
  }).default({ limit: 20, offset: 0 });

  const defaultTotalSchema = z.strictObject({
    limit: z.coerce.number().min(1).max(100).default(20),
    offset: z.coerce.number().min(0).max(1e9).default(0),
    total: z.coerce.number().min(0),
  });

  return { defaultSchema, defaultTotalSchema };
}
