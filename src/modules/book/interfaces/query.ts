import * as common from 'src/modules/common';
import { z } from 'zod';

import { attribute } from './attributes';

const { filter, sort } = common.query;

// An input default keeps Swagger UI from populating every optional operator.
export const filterSchema = z.strictObject({
  title: filter.composeSchema.STRING({ schema: attribute.titleSchema }),
  title_length: filter.composeSchema.NUMBER({ schema: z.coerce.number().int().min(0).meta({
    description: 'Title character count (PostgreSQL char_length); a computed predicate filter.',
  }) }),
}).prefault({});

export type FilterKey = keyof Required<z.infer<typeof filterSchema>>;

// Admission and normalization happen once in RequestValidator. SQL LIMIT/OFFSET
// require integers; retain coercion/defaults, including null -> 0 for offset.
export const pageSchema = z.strictObject({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).max(1e9).default(0),
}).default({ limit: 20, offset: 0 });

export const sortSchema = sort.defaultSchema;
