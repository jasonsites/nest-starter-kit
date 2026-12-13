import { Selectable } from 'kysely';
import { EntityMetaFields, RecordStatus } from 'src/database';
import { JsonObject } from 'src/database/database';
import { PageQueryWithTotal, ResponseQueryListPartial, SortQuery } from 'src/modules/common';
import { uuidv7 } from 'uuidv7';

import { chance } from '../chance';

export class MetaFieldsFX {
  protected meta: Selectable<EntityMetaFields>;

  constructor() {
    this.meta = {
      status: 'active',
      created_context: { user_id: uuidv7() },
      created_on: chance.date(),
      modified_context: { trace_id: uuidv7(), user_id: uuidv7() },
      modified_on: chance.date(),
    };
  }

  createdContext(o: JsonObject) {
    this.meta.created_context = o;
    return this;
  }

  createdOn(d: Date) {
    this.meta.created_on = d;
    return this;
  }

  modifiedContext(o: JsonObject) {
    this.meta.modified_context = o;
    return this;
  }

  modifiedOn(d: Date) {
    this.meta.modified_on = d;
    return this;
  }

  status(s: RecordStatus) {
    this.meta.status = s;
    return this;
  }

  build(): Selectable<EntityMetaFields> {
    return this.meta;
  }
}

export class ResponseQueryListPartialFX {
  private query: ResponseQueryListPartial;

  constructor() {
    this.query = {
      page: {
        limit: chance.integer({ min: 20, max: 200 }),
        offset: chance.integer({ min: 0, max: 10 }),
        total: chance.integer({ min: 100, max: 1000 }),
      },
      sort: [{
        modified_on: chance.pickone(['asc', 'desc']),
      }],
    };
  }

  page(x: PageQueryWithTotal) {
    this.query.page = x;
    return this;
  }

  sort(x: SortQuery) {
    this.query.sort = x;
    return this;
  }

  build(): ResponseQueryListPartial {
    return this.query;
  }
}
