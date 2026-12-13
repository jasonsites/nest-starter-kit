import { modelSchema } from 'src/modules/book/interfaces';
import { assertModel } from 'test/assertions/book/marshaller';
import { BookEntityModelFx } from 'test/fixtures';

import { BookModelMarshaller } from './model';

describe('BookModelMarshaller', () => {
  it('projects the entity and its audit fields without a container', () => {
    const entityModel = new BookEntityModelFx().build();
    const actual = new BookModelMarshaller().marshalModel(entityModel);

    expect(modelSchema.parse(actual)).toEqual(actual);
    assertModel({ actual, expected: { model: entityModel } });
  });
});
