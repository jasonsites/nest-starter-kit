import { uuidv7 } from 'uuidv7';
import { z } from 'zod';

export const model = modelCollection();

export type MetaBase = z.infer<typeof model.meta.baseSchema>;
export type MetaStatus = 'active' | 'deleted';

/**
 * Common model schema collection
 * @private
 */
function modelCollection() {
  const idSchema = z.guid().meta({
    description: 'Resource ID',
    examples: [uuidv7()],
  });

  const meta = metaCollection();

  return { idSchema, meta };
}

/**
 * Common model metadata schema collection
 * @private
 */
function metaCollection() {
  const createdOnSchema = z.string().meta({
    description: 'Created ISO datetime string',
    examples: [new Date().toISOString()],
  });

  const impersonatorIdSchema = z.string().optional();

  const modifiedOnSchema = z.string().meta({
    description: 'Modified ISO datetime string',
    examples: [new Date().toISOString()],
  });

  const statusSchema = z.enum(['active', 'deleted']).meta({
    description: 'Resource status',
    examples: ['active'],
  });

  const traceIdSchema = z.guid().meta({
    description: 'Trace ID',
    examples: [uuidv7()],
  });

  const userIdSchema = z.guid().meta({
    description: 'User ID',
    examples: [uuidv7()],
  });

  const createdContextPartialSchema = z.strictObject({
    user_id: userIdSchema,
  }).meta({ description: 'Created context' });

  const createdContextSchema = createdContextPartialSchema.extend({
    impersonator_id: impersonatorIdSchema.optional(),
  }).meta({ description: 'Created context' });

  const modifiedContextPartialSchema = z.strictObject({
    trace_id: traceIdSchema,
    user_id: userIdSchema,
  }).meta({ description: 'Modified context' });

  const modifiedContextSchema = modifiedContextPartialSchema.extend({
    impersonator_id: impersonatorIdSchema.optional(),
  }).meta({ description: 'Modified context' });

  const auditSchema = z.strictObject({
    created_on: createdOnSchema,
    created_context: createdContextSchema,
    modified_on: modifiedOnSchema,
    modified_context: modifiedContextSchema,
  });

  const baseSchema = auditSchema.extend({
    status: statusSchema,
  });

  const statusOnlySchema = z.strictObject({
    status: statusSchema,
  });

  return {
    auditSchema,
    baseSchema,
    createdContextPartialSchema,
    createdContextSchema,
    createdOnSchema,
    impersonatorIdSchema,
    modifiedContextPartialSchema,
    modifiedContextSchema,
    modifiedOnSchema,
    statusOnlySchema,
    statusSchema,
    traceIdSchema,
    userIdSchema,
  };
}
