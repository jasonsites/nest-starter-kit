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

  getImpersonatorId(): string | undefined {
    return this.cls.get(this.key.IMPERSONATOR_ID);
  }
  setImpersonatorId(id: string): void {
    this.cls.set(this.key.IMPERSONATOR_ID, id);
  }

  getTenantId(): string {
    const value = this.cls.get(this.key.TENANT_ID);
    if (!value) throw new Error(`"${this.key.TENANT_ID}" unset`);
    return value;
  }
  getTenantIdUnsafe(): string | undefined {
    return this.cls.get(this.key.TENANT_ID);
  }
  setTenantId(id: string): void {
    this.cls.set(this.key.TENANT_ID, id);
  }

  getTraceId(): string | undefined {
    return this.cls.get(this.key.CORRELATION_ID);
  }
  setTraceId(id: string): void {
    if (!id) throw new Error(`invalid id "${this.key.CORRELATION_ID}"`);
    this.cls.set(this.key.CORRELATION_ID, id);
  }

  getUserId(): string {
    const value = this.cls.get(this.key.USER_ID);
    if (!value) throw new Error(`"${this.key.USER_ID}" unset`);
    return value;
  }
  getUserIdUnsafe(): string | undefined {
    return this.cls.get(this.key.USER_ID);
  }
  setUserId(id: string): void {
    this.cls.set(this.key.USER_ID, id);
  }

  getAuditContext(): AuditContext {
    return {
      trace_id: this.getTraceId(),
      impersonator_id: this.getImpersonatorId(),
      user_id: this.getUserId(),
    };
  }
}
