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
  getImpersonatorID: Mock;
  setImpersonatorID: Mock;
  getTenantID: Mock;
  getTenantIDUnsafe: Mock;
  setTenantID: Mock;
  getTraceID: Mock;
  setTraceID: Mock;
  getUserID: Mock;
  getUserIDUnsafe: Mock;
  setUserID: Mock;
  getAuditContext: Mock;

  constructor(params: ContextData) {
    this.getIdempotencyKey = vi.fn().mockReturnValue(params.idempotencyKey);
    this.setIdempotencyKey = vi.fn();
    this.getImpersonatorID = vi.fn().mockReturnValue(params.impersonatorID);
    this.setImpersonatorID = vi.fn();
    this.getTenantID = vi.fn().mockReturnValue(params.tenantID);
    this.getTenantIDUnsafe = vi.fn().mockReturnValue(params.tenantID);
    this.setTenantID = vi.fn();
    this.getTraceID = vi.fn().mockReturnValue(params.traceID);
    this.setTraceID = vi.fn();
    this.getUserID = vi.fn().mockReturnValue(params.userID);
    this.getUserIDUnsafe = vi.fn().mockReturnValue(params.userID);
    this.setUserID = vi.fn();
    this.getAuditContext = vi.fn().mockImplementation(() => ({
      user_id: params.userID,
      trace_id: params.traceID,
      impersonator_id: params.impersonatorID,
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
