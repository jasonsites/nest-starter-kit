import { RegisterZodDto, createZodDto } from 'src/openapi/application';
import { z } from 'zod';

import {
  BookModelCollectionContainer,
  BookModelItemContainer,
  modelCollectionContainerMetaSchema as responseMetaCollectionSchema,
  modelSchema as responseResourceSchema,
} from './model';

// response dtos
export const responseDTOItemSchema = z.strictObject({
  data: responseResourceSchema,
});

export const responseDTOCollectionSchema = z.strictObject({
  data: z.array(responseResourceSchema),
  meta: responseMetaCollectionSchema,
});

@RegisterZodDto
export class BookDTOResponseItem extends createZodDto(responseDTOItemSchema) { }
@RegisterZodDto
export class BookDTOResponseCollection extends createZodDto(responseDTOCollectionSchema) { }

// response marshallers
export function marshalItemResponse(container: BookModelItemContainer): BookDTOResponseItem {
  const { data } = container;
  return { data };
}

export function marshalCollectionResponse(container: BookModelCollectionContainer): BookDTOResponseCollection {
  const { data, meta } = container;
  return { meta, data };
}
