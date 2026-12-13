import { Selectable } from 'kysely';
import { BookEntity } from 'src/database';
import { BookEntityModel } from 'src/modules/book/repository';
import { uuidv7 } from 'uuidv7';

import { chance } from '../chance';
import { MetaFieldsFX } from '../common/model';

export class BookEntityModelFX {
  private model: BookEntityModel;

  constructor() {
    this.model = { record: new BookRecordFX().build() };
  }

  record(x: Selectable<BookEntity>) {
    this.model.record = x;
    return this;
  }

  build(): BookEntityModel {
    return this.model;
  }
}

export class BookRecordFX extends MetaFieldsFX {
  private entity: Selectable<BookEntity>;

  constructor() {
    super();

    this.entity = {
      id: uuidv7(),
      tenant_id: uuidv7(),

      title: chance.word(),

      ...this.meta,
    };
  }

  id(x: string) {
    this.entity.id = x;
    return this;
  }

  tenantID(x: string) {
    this.entity.tenant_id = x;
    return this;
  }

  title(x: string) {
    this.entity.title = x;
    return this;
  }

  build(): Selectable<BookEntity> {
    return { ...this.entity, ...this.meta };
  }
}
