import { Injectable } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';

import { AuditContext, Context } from './interfaces';

@Injectable()
export class ContextService implements Context {
  constructor(private readonly cls: ClsService) { }

  private readonly key = {
    CORRELATION_ID: 'trace_id',
    IDEMPOTENCY_KEY: 'idempotency_key',
    IMPERSONATOR_ID: 'impersonator_id',
    TENANT_ID: 'tenant_id',
    USER_ID: 'user_id',
  };

  getIdempotencyKey(): string | undefined {
    return this.cls.get(this.key.IDEMPOTENCY_KEY);
  }
  setIdempotencyKey(key: string): void {
    this.cls.set(this.key.IDEMPOTENCY_KEY, key);
  }

  getImpersonatorID(): string | undefined {
    return this.cls.get(this.key.IMPERSONATOR_ID);
  }
  setImpersonatorID(id: string): void {
    this.cls.set(this.key.IMPERSONATOR_ID, id);
  }

  getTenantID(): string {
    const value = this.cls.get(this.key.TENANT_ID);
    if (!value) throw new Error(`"${this.key.TENANT_ID}" unset`);
    return value;
  }
  getTenantIDUnsafe(): string | undefined {
    return this.cls.get(this.key.TENANT_ID);
  }
  setTenantID(id: string): void {
    this.cls.set(this.key.TENANT_ID, id);
  }

  getTraceID(): string | undefined {
    return this.cls.get(this.key.CORRELATION_ID);
  }
  setTraceID(id: string): void {
    if (!id) throw new Error(`invalid id "${this.key.CORRELATION_ID}"`);
    this.cls.set(this.key.CORRELATION_ID, id);
  }

  getUserID(): string {
    const value = this.cls.get(this.key.USER_ID);
    if (!value) throw new Error(`"${this.key.USER_ID}" unset`);
    return value;
  }
  getUserIDUnsafe(): string | undefined {
    return this.cls.get(this.key.USER_ID);
  }
  setUserID(id: string): void {
    this.cls.set(this.key.USER_ID, id);
  }

  getAuditContext(): AuditContext {
    return {
      trace_id: this.getTraceID(),
      impersonator_id: this.getImpersonatorID(),
      user_id: this.getUserID(),
    };
  }
}
