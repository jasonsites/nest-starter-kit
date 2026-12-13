import { Injectable } from '@nestjs/common';
import {
  CollectionContainerContext,
  ContainerMetaMarshallerInput,
  createContainerMarshaller,
  marshalPageData,
} from 'src/modules/common';

import { BookModelMarshaller } from './model';
import {
  BookModelCollectionContainer,
  BookModelCollectionContainerMeta,
  BookModelItemContainer,
  BookQueryCollectionNormalized,
} from '../../interfaces';
import { BookEntityModel } from '../interfaces';

@Injectable()
export class BookContainerMarshaller {
  readonly marshalItem: (params: { entityModel: BookEntityModel }) => BookModelItemContainer;

  readonly marshalCollection: (params: {
    containerContext: CollectionContainerContext;
    entityModels: BookEntityModel[];
    query: BookQueryCollectionNormalized;
  }) => BookModelCollectionContainer;

  constructor(modelMarshaller: BookModelMarshaller) {
    const { marshalItem, marshalCollection } = createContainerMarshaller({
      marshalModel: modelMarshaller.marshalModel.bind(modelMarshaller),
    });
    this.marshalItem = marshalItem;
    this.marshalCollection = (params) => marshalCollection({
      ...params,
      marshalMeta: this.marshalCollectionMeta.bind(this),
    });
  }

  marshalCollectionMeta(
    input: ContainerMetaMarshallerInput<BookQueryCollectionNormalized, CollectionContainerContext>,
  ): BookModelCollectionContainerMeta {
    const { containerContext, query } = input;
    const { limit, offset } = query.page;
    return {
      page: marshalPageData({ limit, offset, total: containerContext.page.total }),
      sort: query.sort,
    };
  }
}
