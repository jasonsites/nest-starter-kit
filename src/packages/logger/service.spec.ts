import { Test } from '@nestjs/testing';
import { ClsService, ContextModule, ContextService } from 'src/packages/context';
import { uuidv7 } from 'uuidv7';

import type { ContextLogger } from './interfaces';
import { ContextLoggerService } from './service';

describe('structured context logger', () => {
  it('enriches records with the current identity only, including during concurrent work', async () => {
    const app = await Test.createTestingModule({ imports: [ContextModule] }).compile();
    try {
      const context = app.get(ContextService);
      const info = vi.fn();
      const metadata = { name: 'nsk', version: '1' };
      const logger = new ContextLoggerService({ metadata, context, logger: { exclude: ['ignored'] } },
        { info } as unknown as ContextLogger);
      await Promise.all([uuidv7(), undefined].map(impersonator_id => app.get(ClsService).run(async () => {
        const tenant_id = uuidv7();
        const user_id = uuidv7();
        const trace_id = uuidv7();
        context.setTraceID(trace_id);
        context.setTenantID(tenant_id);
        context.setUserID(user_id);
        context.setIdempotencyKey('private-retry-key');
        if (impersonator_id) context.setImpersonatorID(impersonator_id);
        await new Promise(resolve => setImmediate(resolve));
        logger.info('request', { tags: ['http', 'test'] });
        expect(info).toHaveBeenLastCalledWith('request', {
          ...metadata, tags: 'http,test',
          context: { trace_id, tenant_id, user_id, ...(impersonator_id ? { impersonator_id } : {}) },
        }, undefined);
      })));
      logger.info('ignored', { source: 'ignored' });
      logger.info('outside request');
      expect(info).toHaveBeenCalledTimes(3);
      expect(info.mock.calls.at(-1)?.[1].context).toBeUndefined();
    } finally {
      await app.close();
    }
  });
});
