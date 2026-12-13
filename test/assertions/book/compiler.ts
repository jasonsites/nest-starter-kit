import { BookDtoRequestCreate, BookDtoRequestPatch } from 'src/modules/book/interfaces';
import { ContextData } from 'test/interfaces';

import {
  assertCompileInsertAudit,
  assertCompileInsertIds,
  assertCompileUpdateAudit,
  assertCompileUpdateIds,
} from '../common/compiler';

export function assertCompileInsert(params: {
  actual: any;
  expected: { context: ContextData; dto: BookDtoRequestCreate; };
}) {
  const { actual, expected } = params;
  const { attributes } = expected.dto.data;
  assertCompileInsertIds({ actual, expected });
  assertCompileInsertAudit({ actual, expected });
  expect(actual).toHaveProperty('title', attributes.title);
}

export function assertCompileUpdate(params: {
  actual: any;
  expected: { context: ContextData; dto: BookDtoRequestCreate | BookDtoRequestPatch; };
}) {
  const { actual, expected } = params;
  const { attributes } = expected.dto.data;
  assertCompileUpdateIds({ actual });
  assertCompileUpdateAudit({ actual, expected });
  expect(actual).toHaveProperty('title', attributes.title);
}
