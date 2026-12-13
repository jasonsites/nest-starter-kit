import { ZodNullable, ZodType, z } from 'zod';

import { FilterOperator } from '../../repository';

export const filter = filterCollection();

/**
 * Common filter query schema collection
 * @private
 */
function filterCollection() {
  const operatorSetKey = {
    BOOLEAN: 'BOOLEAN',
    NUMBER: 'NUMBER',
    NUMBER_NULLABLE: 'NUMBER_NULLABLE',
    STRING: 'STRING',
    UUID: 'UUID',
  } as const;

  const eqOperators: FilterOperator[] = ['eq', 'neq'];
  const inOperators: FilterOperator[] = ['in', 'nin'];
  const likeOperators: FilterOperator[] = ['ilike', 'nilike'];
  const rangeOperators: FilterOperator[] = ['lt', 'lte', 'gt', 'gte'];

  const operatorSet: { [key in keyof typeof operatorSetKey]: FilterOperator[] } = {
    BOOLEAN: eqOperators,
    NUMBER: [...eqOperators, ...rangeOperators], // TODO: maybe support inOperators
    NUMBER_NULLABLE: [...eqOperators, ...rangeOperators],
    STRING: [...eqOperators, ...inOperators, ...likeOperators],
    UUID: [...eqOperators, ...inOperators],
  };

  function booleanSchema() {
    const validSchema = z.string().transform((s) => s === 'true' ? true : s === 'false' ? false : s)
      .refine((value) => value === true || value === false, {
        message: 'Filter value must be \'true\' or \'false\'',
      });

    return z.union([
      z.strictObject({ eq: validSchema }),
      z.strictObject({ neq: validSchema }),
    ]).optional();
  }

  function numberSchema(params: { schema: ZodType<number, any> | ZodNullable<ZodType<number, any>> }) {
    const { schema } = params;
    if (isNullableNumber(schema)) return numericSchema({ schema: schema.unwrap(), nullable: true });
    return numericSchema({ schema, nullable: false });
  }

  function isNullableNumber(
    schema: ZodType<number, any> | ZodNullable<ZodType<number, any>>,
  ): schema is ZodNullable<ZodType<number, any>> {
    return schema instanceof ZodNullable;
  }

  function nullableNumberSchema(params: { schema: ZodType<number, any> }) {
    return numericSchema({ ...params, nullable: true });
  }

  function numericSchema(params: { schema: ZodType<number, any>; nullable: boolean }) {
    const { schema, nullable } = params;
    // Guard null before coercion (Number(null) === 0). Only equality admits
    // null, explicitly opted into by the nullable schema.
    const numericValue = z.union([z.number(), z.string()]).pipe(schema);
    const composite = operatorSet.NUMBER.reduce((memo, op) => {
      memo[op] = (nullable && eqOperators.includes(op)
        ? z.union([z.null(), z.literal('null').transform(() => null), numericValue])
        : numericValue).optional();
      return memo;
    }, {} as Record<FilterOperator, ZodType>);

    return z.strictObject(composite).optional();
  }

  // qs gives us a scalar for one key and an array for repeated keys.
  function membershipSchema<T extends ZodType>(item: T) {
    return z.union([z.array(item).min(1), item]).transform((value) => Array.isArray(value) ? value : [value]);
  }

  function stringSchema(params: {
    operators?: FilterOperator[],
    schema: ZodType<string | null, string | null>,
  }) {
    const { operators, schema } = params;

    const validOperators = operators ?? operatorSet.STRING;

    const composite = validOperators.reduce((memo, op) => {
      const valueSchema = eqOperators.includes(op) ? schema : schema.refine((value) => value !== null);
      memo[op] = (inOperators.includes(op) ? membershipSchema(valueSchema) : valueSchema).optional();
      return memo;
    }, {} as Record<FilterOperator, ZodType>);

    return z.strictObject(composite).optional();
  }

  function uuidSchema(params: { extensions?: FilterOperator[], schema: ZodType<string, string> }) {
    const { extensions, schema } = params;

    return z.union([
      z.strictObject({ eq: schema }),
      z.strictObject({ neq: schema }),
      z.strictObject({ in: membershipSchema(schema) }),
      z.strictObject({ nin: membershipSchema(schema) }),
      ...extensions?.map((op) => z.strictObject({ [op]: schema })) ?? [],
    ]).optional();
  }

  const defaultSchema = z.record(z.string(), z.unknown()).default({});

  const composeSchema = {
    [operatorSetKey.BOOLEAN]: booleanSchema,
    [operatorSetKey.NUMBER]: numberSchema,
    [operatorSetKey.NUMBER_NULLABLE]: nullableNumberSchema,
    [operatorSetKey.STRING]: stringSchema,
    [operatorSetKey.UUID]: uuidSchema,
  };

  return { defaultSchema, composeSchema };
}
