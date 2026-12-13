import { ContextData } from 'test/interfaces';
import { uuidv7 } from 'uuidv7';

export class ContextDataFx {
  private context: ContextData;

  constructor() {
    this.context = {
      idempotencyKey: uuidv7(),
      tenantId: uuidv7(),
      traceId: uuidv7(),
      userId: uuidv7(),
    };
  }

  idempotencyKey(x: string) {
    this.context.idempotencyKey = x;
    return this;
  }

  impersonatorId(x: string) {
    this.context.impersonatorId = x;
    return this;
  }

  tenantId(x: string) {
    this.context.tenantId = x;
    return this;
  }

  traceId(x: string) {
    this.context.traceId = x;
    return this;
  }

  userId(x: string) {
    this.context.userId = x;
    return this;
  }

  build(): ContextData {
    return this.context;
  }
}
