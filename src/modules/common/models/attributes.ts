import { uuidv7 } from 'uuidv7';
import { z } from 'zod';

export const attribute = attributeCollection();

/**
 * Common attribute schema collection
 * @private
 */
function attributeCollection() {
  const groupIdSchema = z.guid().meta({
    description: 'Group ID',
    examples: [uuidv7()],
  });

  const tenantIdSchema = z.guid().meta({
    description: 'Tenant ID',
    examples: [uuidv7()],
  });

  const userIdSchema = z.guid().meta({
    description: 'User ID',
    examples: [uuidv7()],
  });

  return {
    groupIdSchema,
    tenantIdSchema,
    userIdSchema,
  };
}
