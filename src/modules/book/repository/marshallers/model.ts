import { Injectable } from '@nestjs/common';
import { marshalModelMeta } from 'src/modules/common';

import { BOOK_TYPE, BookModel } from '../../interfaces/model';
import { BookEntityModel } from '../interfaces';

@Injectable()
export class BookModelMarshaller {
  marshalModel(entityModel: BookEntityModel): BookModel {
    const { record } = entityModel;

    return {
      type: BOOK_TYPE,
      id: record.id,
      meta: marshalModelMeta(entityModel),
      attributes: {
        tenant_id: record.tenant_id,
        title: record.title,
      },
    };
  }
}
