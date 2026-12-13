import { BookDTORequestCreate, BookDTORequestPatch } from 'src/modules/book/interfaces';
import { ContextData } from 'test/interfaces';

import {
  assertCompileInsertAudit,
  assertCompileInsertIDs,
  assertCompileUpdateAudit,
  assertCompileUpdateIDs,
} from '../common/compiler';

export function assertCompileInsert(params: {
  actual: any;
  expected: { context: ContextData; dto: BookDTORequestCreate; };
}) {
  const { actual, expected } = params;
  const { attributes } = expected.dto.data;
  assertCompileInsertIDs({ actual, expected });
  assertCompileInsertAudit({ actual, expected });
  expect(actual).toHaveProperty('title', attributes.title);
}

export function assertCompileUpdate(params: {
  actual: any;
  expected: { context: ContextData; dto: BookDTORequestCreate | BookDTORequestPatch; };
}) {
  const { actual, expected } = params;
  const { attributes } = expected.dto.data;
  assertCompileUpdateIDs({ actual });
  assertCompileUpdateAudit({ actual, expected });
  expect(actual).toHaveProperty('title', attributes.title);
}
