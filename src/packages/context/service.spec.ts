import { Test } from '@nestjs/testing';
import { uuidv7 } from 'uuidv7';

import { ClsService, ContextModule, ContextService } from './index';

describe('ContextService', () => {
  it('fails closed without an actor and stores only five fields in isolated async scopes', async () => {
    const app = await Test.createTestingModule({ imports: [ContextModule] }).compile();
    try {
      const cls = app.get(ClsService);
      const context = app.get(ContextService);
      expect(() => context.getTenantID()).toThrow('tenant_id');
      expect(() => context.getUserID()).toThrow('user_id');
      expect(() => context.getAuditContext()).toThrow('user_id');
      await Promise.all([uuidv7(), undefined].map(impersonator_id => cls.run(async () => {
        const user_id = uuidv7();
        const tenant_id = uuidv7();
        const trace_id = uuidv7();
        const idempotency_key = uuidv7();
        context.setTenantID(tenant_id);
        context.setUserID(user_id);
        context.setTraceID(trace_id);
        context.setIdempotencyKey(idempotency_key);
        if (impersonator_id) context.setImpersonatorID(impersonator_id);
        await new Promise(resolve => setImmediate(resolve));
        expect(context.getAuditContext()).toEqual({ user_id, trace_id, impersonator_id });
        expect(context.getTenantID()).toBe(tenant_id);
        expect(context.getImpersonatorID()).toBe(impersonator_id);
        expect(cls.get()).toStrictEqual({
          trace_id, tenant_id, user_id, idempotency_key, ...(impersonator_id ? { impersonator_id } : {}),
        });
      })));
      expect(context.getTenantIDUnsafe()).toBeUndefined();
    } finally {
      await app.close();
    }
  });
});
