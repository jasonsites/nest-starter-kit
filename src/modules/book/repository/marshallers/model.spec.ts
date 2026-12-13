import { modelSchema } from 'src/modules/book/interfaces';
import { assertModel } from 'test/assertions/book/marshaller';
import { BookEntityModelFX } from 'test/fixtures';

import { BookModelMarshaller } from './model';

describe('BookModelMarshaller', () => {
  it('projects the entity and its audit fields without a container', () => {
    const entityModel = new BookEntityModelFX().build();
    const actual = new BookModelMarshaller().marshalModel(entityModel);

    expect(modelSchema.parse(actual)).toEqual(actual);
    assertModel({ actual, expected: { model: entityModel } });
  });
});
