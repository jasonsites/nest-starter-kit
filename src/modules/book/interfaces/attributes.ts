import { z } from 'zod';

export const attribute = attributeCollection();

/**
 * Book attribute schema collection
 * @private
 */
function attributeCollection() {
  const titleSchema = z.string().meta({
    description: 'Title',
    examples: ['Do Androids Dream of Electric Sheep?'],
  });

  return { titleSchema };
}
