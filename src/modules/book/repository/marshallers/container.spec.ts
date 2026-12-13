import { Test, TestingModule } from '@nestjs/testing';
import {
  collectionQuerySchema,
  modelCollectionContainerSchema,
  modelItemContainerSchema,
} from 'src/modules/book/interfaces';
import { assertModel, assertModelContainer } from 'test/assertions/book/marshaller';
import { BookEntityModelFx } from 'test/fixtures';

import { BookContainerMarshaller } from './container';
import { BookModelMarshaller } from './model';

describe('BookContainerMarshaller', () => {
  let tm: TestingModule;
  let marshaller: BookContainerMarshaller;

  beforeAll(async () => {
    tm = await Test.createTestingModule({ providers: [BookModelMarshaller, BookContainerMarshaller] }).compile();
    marshaller = tm.get(BookContainerMarshaller);
  });
  afterAll(async () => { await tm?.close(); });

  it('marshals an item directly, without an array or container metadata', () => {
    const entityModel = new BookEntityModelFx().build();
    const actual = marshaller.marshalItem({ entityModel });
    expect(modelItemContainerSchema.parse(actual)).toEqual(actual);
    expect(Object.keys(actual)).toEqual(['data']);
    assertModel({ actual: actual.data, expected: { model: entityModel } });
  });

  it.each([0, 1, 3])('marshals %i models with page and sort metadata but no filters', (length) => {
    const entityModels = Array.from({ length }, () => new BookEntityModelFx().build());
    const query = collectionQuerySchema.parse({
      filter: { title_length: { gte: '1' } },
      page: { limit: '10', offset: '5' },
      sort: [{ created_on: 'asc' }, { modified_on: 'desc' }],
    });
    const total = 5 + length;
    const actual = marshaller.marshalCollection({ entityModels, query, containerContext: { page: { total } } });

    expect(modelCollectionContainerSchema.parse(actual)).toEqual(actual);
    expect(actual.meta).toStrictEqual({ page: { limit: 10, offset: 5, total }, sort: query.sort });
    assertModelContainer({ actual, expected: { models: entityModels } });
  });
});
