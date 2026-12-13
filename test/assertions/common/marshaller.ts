import { strict as assert } from 'node:assert';

import { InternalServerErrorException } from '@nestjs/common';
import { EntityModelWithMetaFields, RecordStatus } from 'src/database';
import { JsonObject } from 'src/database/database';

export function assertContainerError(error: unknown, len: number) {
  assert(error instanceof InternalServerErrorException);
  expect(error.message).toBe('Internal Server Error Exception');
  const message = `marshal input data with length '${len}' must contain one and only one object for single object serialization`;
  expect(error.cause).toBe(message);
}

export function assertModelMeta(params: {
  actual: any;
  expected: { model: EntityModelWithMetaFields, status?: RecordStatus },
}) {
  const { actual, expected } = params;

  assertModelMetaCreatedFields({ actual, expected });
  assertModelMetaModifiedFields({ actual, expected });
  assertModelMetaStatusField({ actual, expected });
}

export function assertModelMetaCreatedFields(params: {
  actual: any;
  expected: { model: EntityModelWithMetaFields },
}) {
  const { actual, expected } = params;
  const { record } = expected.model;

  // created_on
  expect(actual.created_on).toEqual(record.created_on.toISOString());

  // created_context
  expect(actual).toHaveProperty('created_context');
  const { created_context } = actual;
  const expectedContext = record.created_context as JsonObject;
  expect(created_context).toHaveProperty('user_id', expectedContext.user_id);
  if (created_context.impersonator_id) {
    expect(created_context.impersonator_id).toBe(expectedContext.impersonator_id);
  }
}

export function assertModelMetaModifiedFields(params: {
  actual: any;
  expected: { model: EntityModelWithMetaFields },
}) {
  const { actual, expected } = params;
  const { record } = expected.model;

  // modified_on
  expect(actual.modified_on).toEqual(record.modified_on.toISOString());

  // modified_context
  expect(actual).toHaveProperty('modified_context');
  const { modified_context } = actual;
  const expectedContext = record.modified_context as JsonObject;
  expect(modified_context).toHaveProperty('trace_id', expectedContext.trace_id);
  expect(modified_context).toHaveProperty('user_id', expectedContext.user_id);
  if (modified_context.impersonator_id) {
    expect(modified_context.impersonator_id).toBe(expectedContext.impersonator_id);
  }
}

export function assertModelMetaStatusField(params: {
  actual: any;
  expected: { model: EntityModelWithMetaFields, status?: RecordStatus },
}) {
  const { actual, expected } = params;
  const { status = 'active' } = expected;

  expect(actual).toHaveProperty('status', status);
}
