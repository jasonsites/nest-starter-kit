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

  const impersonatorIDSchema = z.string().optional();

  const modifiedOnSchema = z.string().meta({
    description: 'Modified ISO datetime string',
    examples: [new Date().toISOString()],
  });

  const statusSchema = z.enum(['active', 'deleted']).meta({
    description: 'Resource status',
    examples: ['active'],
  });

  const traceIDSchema = z.guid().meta({
    description: 'Trace ID',
    examples: [uuidv7()],
  });

  const userIDSchema = z.guid().meta({
    description: 'User ID',
    examples: [uuidv7()],
  });

  const createdContextPartialSchema = z.strictObject({
    user_id: userIDSchema,
  }).meta({ description: 'Created context' });

  const createdContextSchema = createdContextPartialSchema.extend({
    impersonator_id: impersonatorIDSchema.optional(),
  }).meta({ description: 'Created context' });

  const modifiedContextPartialSchema = z.strictObject({
    trace_id: traceIDSchema,
    user_id: userIDSchema,
  }).meta({ description: 'Modified context' });

  const modifiedContextSchema = modifiedContextPartialSchema.extend({
    impersonator_id: impersonatorIDSchema.optional(),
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
    impersonatorIDSchema,
    modifiedContextPartialSchema,
    modifiedContextSchema,
    modifiedOnSchema,
    statusOnlySchema,
    statusSchema,
    traceIDSchema,
    userIDSchema,
  };
}
