import { BOOK_TYPE, BookDtoRequestCreate, BookDtoRequestPatch } from 'src/modules/book/interfaces';
import { uuidv7 } from 'uuidv7';

import { chance } from '../chance';

export class BookDtoRequestCreateFx {
  private dto: BookDtoRequestCreate;

  constructor() {
    this.dto = {
      data: {
        type: BOOK_TYPE,
        attributes: {
          title: chance.word(),
        },
      },
    };
  }

  title(x: string) {
    this.dto.data.attributes.title = x;
    return this;
  }

  build(): BookDtoRequestCreate {
    return this.dto;
  }
}

export class BookDtoRequestPatchFx {
  private dto: BookDtoRequestPatch;

  constructor() {
    this.dto = {
      data: {
        type: BOOK_TYPE,
        id: uuidv7(),
        attributes: {
          title: chance.word(),
        },
      },
    };
  }

  id(x: string) {
    this.dto.data.id = x;
    return this;
  }

  title(x: string) {
    this.dto.data.attributes.title = x;
    return this;
  }

  build(): BookDtoRequestPatch {
    return this.dto;
  }
}
