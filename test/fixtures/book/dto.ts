import { BOOK_TYPE, BookDTORequestCreate, BookDTORequestPatch } from 'src/modules/book/interfaces';
import { uuidv7 } from 'uuidv7';

import { chance } from '../chance';

export class BookDTORequestCreateFX {
  private dto: BookDTORequestCreate;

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

  build(): BookDTORequestCreate {
    return this.dto;
  }
}

export class BookDTORequestPatchFX {
  private dto: BookDTORequestPatch;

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

  build(): BookDTORequestPatch {
    return this.dto;
  }
}
