import * as common from 'src/modules/common';
import { z } from 'zod';

import { attribute } from './attributes';
import { sortSchema } from './query';

// type
export const BOOK_TYPE = 'domain_book';

export const typeSchema = z.literal(BOOK_TYPE).meta({
  description: 'Resource type',
  examples: [BOOK_TYPE],
});

export type BookType = z.infer<typeof typeSchema>;

// model meta
export const modelMetaSchema = common.model.meta.baseSchema;
export type BookMeta = z.infer<typeof modelMetaSchema>;

// model attributes
export const modelAttributesSchema = z.strictObject({
  tenant_id: common.attribute.tenantIdSchema,
  title: attribute.titleSchema,
});

export type BookAttributes = z.infer<typeof modelAttributesSchema>;

// model
export const modelSchema = z.strictObject({
  type: typeSchema,
  id: common.model.idSchema,
  meta: modelMetaSchema,
  attributes: modelAttributesSchema,
});

export type BookModel = z.infer<typeof modelSchema>;

// Collection output is already normalized: no coercion, defaults or echoed filters.
export const modelCollectionContainerMetaSchema = z.strictObject({
  page: z.strictObject({
    limit: z.number().int().min(1).max(100),
    offset: z.number().int().min(0).max(1e9),
    total: z.number().int().min(0),
  }),
  sort: sortSchema.removeDefault(),
});

export const modelItemContainerSchema = z.strictObject({
  data: modelSchema,
});

export const modelCollectionContainerSchema = z.strictObject({
  data: z.array(modelSchema),
  meta: modelCollectionContainerMetaSchema,
});

export type BookModelItemContainer = z.infer<typeof modelItemContainerSchema>;
export type BookModelCollectionContainer = z.infer<typeof modelCollectionContainerSchema>;
export type BookModelCollectionContainerMeta = z.infer<typeof modelCollectionContainerMetaSchema>;
