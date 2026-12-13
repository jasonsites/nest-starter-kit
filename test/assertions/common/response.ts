import { ResponseQueryListPartial } from 'src/modules/common';
import { ContextData } from 'test/interfaces';

export function assertResponseQueryListPartial(params: {
  actual: any;
  expected: { query: ResponseQueryListPartial };
}) {
  const { actual, expected } = params;

  expect(actual).toHaveProperty('page');
  expect(actual.page).toHaveProperty('limit', expected.query.page.limit);
  expect(actual.page).toHaveProperty('offset', expected.query.page.offset);
  expect(typeof actual.page.total).toBe('number');
  expect(actual.page).toHaveProperty('total', expected.query.page.total);
  expect(actual).toHaveProperty('sort');
  expect(actual.sort).toEqual(expected.query.sort); // TODO
}

export function assertDetailResponseBase(params: {
  actual: any;
  expected: { context: ContextData, type: string };
}) {
  const { actual, expected } = params;
  expect(actual).toHaveProperty('data');
  assertResponseResourceBase({ actual: actual.data, expected });
}

export function assertResponseResourceBase(params: {
  actual: any;
  expected: { context: ContextData, type: string };
}) {
  const { actual, expected } = params;
  const { context, type } = expected;
  expect(actual).toHaveProperty('type', type);
  expect(actual).toHaveProperty('id');
  expect(actual).toHaveProperty('meta');
  expect(actual).toHaveProperty('attributes');
  const { meta } = actual;
  expect(meta).toHaveProperty('created_context');
  expect(meta.created_context).toHaveProperty('user_id');
  expect(meta).toHaveProperty('created_on');
  expect(meta.created_on).toBeDefined();
  expect(meta).toHaveProperty('modified_context');
  expect(meta.modified_context).toHaveProperty('trace_id', context.traceID);
  expect(meta.modified_context).toHaveProperty('user_id', context.userID);
  expect(meta).toHaveProperty('modified_on');
  expect(meta.modified_on).toBeDefined();
}
