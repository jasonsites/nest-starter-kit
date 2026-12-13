export interface Context {
  getIdempotencyKey(): string | undefined;
  setIdempotencyKey(key: string): void;

  getImpersonatorId(): string | undefined;
  setImpersonatorId(id: string): void;

  getTenantId(): string;
  getTenantIdUnsafe(): string | undefined;
  setTenantId(id: string): void;

  getTraceId(): string | undefined;
  setTraceId(id: string): void;

  getUserId(): string;
  getUserIdUnsafe(): string | undefined;
  setUserId(id: string): void;

  getAuditContext(): AuditContext;
}

export interface AuditContext {
  trace_id?: string;
  impersonator_id?: string;
  user_id: string;
}
