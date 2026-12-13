import {
  BookDTORequestCreate,
  BookDTORequestPatch,
  responseDTOCollectionSchema,
  responseDTOItemSchema,
} from 'src/modules/book/interfaces';
import { BookEntityModel } from 'src/modules/book/repository';
import { ResponseQueryListPartial } from 'src/modules/common';
import { ContextData } from 'test/interfaces';

import { assertModel } from './marshaller';
import { assertDetailResponseBase, assertResponseQueryListPartial } from '../common/response';

export function assertResponseCreate(params: {
  actual: any;
  expected: { context: ContextData; dto: BookDTORequestCreate; };
}) {
  const { actual, expected } = params;
  const { context, dto } = expected;
  responseDTOItemSchema.parse(actual);

  assertDetailResponseBase({ actual, expected: { context, type: 'domain_book' } });
  const { id, meta, attributes } = actual.data;
  expect(id).toBeDefined();
  expect(meta.created_context.user_id).toBe(context.userID);
  expect(attributes).toHaveProperty('tenant_id', context.tenantID);
  expect(attributes).toHaveProperty('title', dto.data.attributes.title);
}

export function assertResponseDetail(params: {
  actual: any,
  expected: { model: BookEntityModel },
}) {
  const { actual, expected } = params;
  responseDTOItemSchema.parse(actual);
  expect(actual).toHaveProperty('data');
  assertModel({ actual: actual.data, expected });
}

export function assertResponseList(params: {
  actual: any,
  expected: { listResponseMeta: ResponseQueryListPartial, models: BookEntityModel[] },
}) {
  const { actual, expected: { listResponseMeta, models } } = params;
  responseDTOCollectionSchema.parse(actual);

  expect(actual).toHaveProperty('meta');
  assertResponseQueryListPartial({ actual: actual.meta, expected: { query: listResponseMeta } });
  expect(actual).toHaveProperty('data');
  expect(actual.data).toHaveLength(models.length);
  actual.data.forEach((resource: any) => {
    const idx = models.findIndex((e) => e.record.id === resource.id);
    assertModel({ actual: resource, expected: { model: models[idx] } });
  });
}

export function assertResponseUpdate(params: {
  actual: any;
  expected: {
    context: ContextData;
    dto: BookDTORequestCreate | BookDTORequestPatch;
    model: BookEntityModel;
  };
}) {
  const { actual, expected } = params;
  const { context, dto, model } = expected;
  responseDTOItemSchema.parse(actual);

  assertDetailResponseBase({ actual, expected: { context, type: 'domain_book' } });
  const { id, meta, attributes } = actual.data;
  expect(id).toBe(model.record.id);
  expect(meta.created_context.user_id).toBeDefined();
  expect(attributes).toHaveProperty('tenant_id', model.record.tenant_id);
  expect(attributes).toHaveProperty('title', dto.data.attributes.title);
}
