import { z } from 'zod';

export const expand = expandCollection();

/**
 * Common expand query schema collection
 * @private
 */
function expandCollection() {
  const composeSchema = function(validExpansions: string[]) {
    return z.array(
      z.string().refine((s) => validExpansions.includes(s), 'Invalid expand option(s)')
    ).default([]);
  };

  const defaultSchema = z.array(z.string()).default([]);

  return { composeSchema, defaultSchema };
}
