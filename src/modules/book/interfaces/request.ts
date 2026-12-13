import { model } from 'src/modules/common';
import { RegisterZodDto, createZodDto } from 'src/openapi/application';
import { z } from 'zod';

import { attribute } from './attributes';
import { typeSchema } from './model';
import { filterSchema, pageSchema, sortSchema } from './query';

// request query
export const collectionQuerySchema = z.strictObject({
  filter: filterSchema,
  page: pageSchema,
  sort: sortSchema,
});

export type BookQueryCollectionInput = z.input<typeof collectionQuerySchema>;
export type BookQueryCollectionNormalized = z.infer<typeof collectionQuerySchema>;

@RegisterZodDto
export class BookDtoQueryCollection extends createZodDto(collectionQuerySchema) { }

// request attributes
export const requestAttributesCreateSchema = z.strictObject({
  title: attribute.titleSchema,
});

export const requestAttributesPatchSchema = requestAttributesCreateSchema.partial();

export type BookRequestAttributesCreate = z.infer<typeof requestAttributesCreateSchema>;
export type BookRequestAttributesPatch = z.infer<typeof requestAttributesPatchSchema>;

// request resources
export const requestResourceCreateSchema = z.strictObject({
  type: typeSchema,
  attributes: requestAttributesCreateSchema,
});

export const requestResourcePatchSchema = z.strictObject({
  type: typeSchema,
  id: model.idSchema,
  attributes: requestAttributesPatchSchema,
});

export type BookResourceCreate = z.infer<typeof requestResourceCreateSchema>;
export type BookResourcePatch = z.infer<typeof requestResourcePatchSchema>;

// request dtos
export const requestDtoCreateSchema = z.strictObject({
  data: requestResourceCreateSchema,
});

export const requestDtoPatchSchema = z.strictObject({
  data: requestResourcePatchSchema,
});

@RegisterZodDto
export class BookDtoRequestCreate extends createZodDto(requestDtoCreateSchema) { }
@RegisterZodDto
export class BookDtoRequestPatch extends createZodDto(requestDtoPatchSchema) { }
