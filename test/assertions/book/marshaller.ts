import { BookEntityModel } from 'src/modules/book/repository';

import { assertModelMeta } from '../common/marshaller';

export function assertModelAttributes(params: {
  actual: any;
  expected: { model: BookEntityModel },
}) {
  const { actual, expected } = params;
  const { record } = expected.model;

  expect(actual).toHaveProperty('tenant_id', record.tenant_id);
  expect(actual).toHaveProperty('title', record.title);
}

export function assertModel(params: {
  actual: any;
  expected: { model: BookEntityModel },
}) {
  const { actual, expected } = params;
  const { model } = expected;

  expect(actual).toHaveProperty('type', 'domain_book');
  expect(actual).toHaveProperty('id', model.record.id);
  assertModelMeta({ actual: actual.meta, expected: { model } });
  assertModelAttributes({ actual: actual.attributes, expected });
}

export function assertModelContainer(params: {
  actual: any;
  expected: { models: BookEntityModel[] },
}) {
  const { expected } = params;

  expect(params.actual.data).toHaveLength(expected.models.length);
  params.actual.data.forEach((actual: any, idx: number) => {
    assertModel({ actual, expected: { model: expected.models[idx] } });
  });
}
