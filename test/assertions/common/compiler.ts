import { ContextData } from 'test/interfaces';

export function assertCompileInsertAudit(params: {
  actual: any;
  expected: { context: ContextData; };
}) {
  const { actual, expected } = params;
  const { context } = expected;

  expect(actual.created_context).toEqual({
    user_id: context.userId,
  });
  expect(actual.created_on).toBeUndefined();
  expect(actual.modified_context).toEqual({
    trace_id: context.traceId,
    user_id: context.userId,
  });
  expect(actual.modified_on).toBeUndefined();
}

export function assertCompileInsertIds(params: {
  actual: any;
  expected: { context: ContextData };
}) {
  const { actual, expected } = params;

  expect(actual.id).toBeDefined();
  expect(actual.tenant_id).toBe(expected.context.tenantId);
}

export function assertCompileUpdateAudit(params: {
  actual: any;
  expected: { context: ContextData };
}) {
  const { actual, expected } = params;
  const { context } = expected;

  expect(actual.created_context).toBeUndefined();
  expect(actual.created_on).toBeUndefined();
  expect(actual.modified_context).toEqual({
    trace_id: context.traceId,
    user_id: context.userId,
  });
  expect(actual.modified_on).toBeDefined();
}

export function assertCompileUpdateIds(params: {
  actual: any;
}) {
  const { actual } = params;

  expect(actual.id).toBeUndefined();
  expect(actual.tenant_id).toBeUndefined();
}
