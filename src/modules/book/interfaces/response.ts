import { RegisterZodDto, createZodDto } from 'src/openapi/application';
import { z } from 'zod';

import {
  BookModelCollectionContainer,
  BookModelItemContainer,
  modelCollectionContainerMetaSchema as responseMetaCollectionSchema,
  modelSchema as responseResourceSchema,
} from './model';

// response dtos
export const responseDtoItemSchema = z.strictObject({
  data: responseResourceSchema,
});

export const responseDtoCollectionSchema = z.strictObject({
  data: z.array(responseResourceSchema),
  meta: responseMetaCollectionSchema,
});

@RegisterZodDto
export class BookDtoResponseItem extends createZodDto(responseDtoItemSchema) { }
@RegisterZodDto
export class BookDtoResponseCollection extends createZodDto(responseDtoCollectionSchema) { }

// response marshallers
export function marshalItemResponse(container: BookModelItemContainer): BookDtoResponseItem {
  const { data } = container;
  return { data };
}

export function marshalCollectionResponse(container: BookModelCollectionContainer): BookDtoResponseCollection {
  const { data, meta } = container;
  return { meta, data };
}
