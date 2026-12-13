/**
 * @overview Mocks for globally available application services
 */

import { Context } from 'src/packages/context';
import { BeforeApplicationShutdown, OnApplicationShutdown } from '@nestjs/common';
import { ContextData } from 'test/interfaces';
import type { Mock } from 'vitest';

export class ContextService implements Context {
  getIdempotencyKey: Mock;
  setIdempotencyKey: Mock;
  getImpersonatorId: Mock;
  setImpersonatorId: Mock;
  getTenantId: Mock;
  getTenantIdUnsafe: Mock;
  setTenantId: Mock;
  getTraceId: Mock;
  setTraceId: Mock;
  getUserId: Mock;
  getUserIdUnsafe: Mock;
  setUserId: Mock;
  getAuditContext: Mock;

  constructor(params: ContextData) {
    this.getIdempotencyKey = vi.fn().mockReturnValue(params.idempotencyKey);
    this.setIdempotencyKey = vi.fn();
    this.getImpersonatorId = vi.fn().mockReturnValue(params.impersonatorId);
    this.setImpersonatorId = vi.fn();
    this.getTenantId = vi.fn().mockReturnValue(params.tenantId);
    this.getTenantIdUnsafe = vi.fn().mockReturnValue(params.tenantId);
    this.setTenantId = vi.fn();
    this.getTraceId = vi.fn().mockReturnValue(params.traceId);
    this.setTraceId = vi.fn();
    this.getUserId = vi.fn().mockReturnValue(params.userId);
    this.getUserIdUnsafe = vi.fn().mockReturnValue(params.userId);
    this.setUserId = vi.fn();
    this.getAuditContext = vi.fn().mockImplementation(() => ({
      user_id: params.userId,
      trace_id: params.traceId,
      impersonator_id: params.impersonatorId,
    }));
  }
}

export class ShutdownService implements BeforeApplicationShutdown, OnApplicationShutdown {
  beforeApplicationShutdown: Mock;
  onApplicationShutdown: Mock;

  constructor() {
    this.beforeApplicationShutdown = vi.fn();
    this.onApplicationShutdown = vi.fn();
  }
}
