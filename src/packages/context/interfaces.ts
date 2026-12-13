export interface Context {
  getIdempotencyKey(): string | undefined;
  setIdempotencyKey(key: string): void;

  getImpersonatorID(): string | undefined;
  setImpersonatorID(id: string): void;

  getTenantID(): string;
  getTenantIDUnsafe(): string | undefined;
  setTenantID(id: string): void;

  getTraceID(): string | undefined;
  setTraceID(id: string): void;

  getUserID(): string;
  getUserIDUnsafe(): string | undefined;
  setUserID(id: string): void;

  getAuditContext(): AuditContext;
}

export interface AuditContext {
  trace_id?: string;
  impersonator_id?: string;
  user_id: string;
}
