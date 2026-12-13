import chance from 'test/fixtures';
import * as mock from 'test/mocks';
import { uuidv7 } from 'uuidv7';

import { compileActivate, compileSoftDelete } from './compiler';

describe('common repository utilities', () => {
  describe('#compileActive', () => {
    it('should compile an active update record', () => {
      const traceID = uuidv7();
      const userID = chance.guid();
      const ctx = new mock.ContextService({ traceID, userID });
      const actual = compileActivate(ctx);
      expect(actual).toHaveProperty('modified_context', {
        user_id: userID,
        trace_id: traceID,
      });
      expect(actual).toHaveProperty('modified_on');
      expect(actual).toHaveProperty('status');
    });
  });

  describe('#compileSoftDelete', () => {
    it('should compile a soft delete update record', () => {
      const traceID = uuidv7();
      const userID = chance.guid();
      const ctx = new mock.ContextService({ traceID, userID });
      const actual = compileSoftDelete(ctx);
      expect(actual).toHaveProperty('modified_context', {
        user_id: userID,
        trace_id: traceID,
      });
      expect(actual).toHaveProperty('modified_on');
      expect(actual).toHaveProperty('status');
    });
  });
});
