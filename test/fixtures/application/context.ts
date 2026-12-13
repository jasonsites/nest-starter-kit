import { ContextData } from 'test/interfaces';
import { uuidv7 } from 'uuidv7';

export class ContextDataFX {
  private context: ContextData;

  constructor() {
    this.context = {
      idempotencyKey: uuidv7(),
      tenantID: uuidv7(),
      traceID: uuidv7(),
      userID: uuidv7(),
    };
  }

  idempotencyKey(x: string) {
    this.context.idempotencyKey = x;
    return this;
  }

  impersonatorID(x: string) {
    this.context.impersonatorID = x;
    return this;
  }

  tenantID(x: string) {
    this.context.tenantID = x;
    return this;
  }

  traceID(x: string) {
    this.context.traceID = x;
    return this;
  }

  userID(x: string) {
    this.context.userID = x;
    return this;
  }

  build(): ContextData {
    return this.context;
  }
}
