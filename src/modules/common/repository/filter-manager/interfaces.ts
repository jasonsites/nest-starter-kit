import { Context } from 'src/packages/context';
import { SelectQueryBuilder } from 'kysely';

/**
 * Filter set.
 * This is the data structure used to define a group of filter conditions for a specific field.
 * Incoming request filters are parsed into this structure.
 * @template K - Union type of allowed filter keys
 */
export type FilterSet<K extends string> = {
  [key in K]?: {
    [operator in FilterOperator]?: any;
  };
}
/**
 * Filter operator
 * The set of supported filter operators.
 */
export type FilterOperator =
  'eq'
  | 'neq'
  | 'ilike'
  | 'nilike'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'in'
  | 'nin'
  | 'nexists';

/**
 * Filter map.
 * This type is used in the FilterManager constructor to configure the data unique to each module.
 * @template K - Union type of allowed filter keys
 */
export type FilterMap<K extends string> = {
  [key in K]: FilterDefinition;
}

/**
 * Filter definition.
 */
type FilterDefinitionBase = {
  /**
   * Optional configuration function to return a FieldConfiguration.
   * The signature has two variations, dependent on the query builder requirements for the field.
   * @param params.ctx    - request context
   * @param params.op     - filter operator
   * @param params.value  - filter value
   */
  configuration?: ((params: { ctx: Context }) => FieldConfiguration)
  | ((params: { ctx: Context, op: FilterOperator, value: any }) => FieldConfiguration);
}

/** Column references and custom predicates are mutually exclusive. */
export type FilterDefinition = FilterDefinitionBase & ({
  field: string;
  predicate?: never;
} | {
  field?: never;
  predicate: <DB, TB extends keyof DB, O>(
    query: SelectQueryBuilder<DB, TB, O>,
    op: FilterOperator,
    value: any,
  ) => SelectQueryBuilder<DB, TB, O>;
});

/**
 * Field configuration.
 */
export type FieldConfiguration = {
  /**
   * Join configurations list.
   */
  joins: JoinConfiguration[];
}

/**
 * Join configuration.
 * This is used to define the joins required to access the field.
 */
export type JoinConfiguration = {
  /**
   * Join key is used to uniquely identify each join query builder.
   * The FilterManager tracks this key to ensure joins are not duplicated.
   * The key's naming convention is: '{parent_table_alias}:{child_table_alias}'
   */
  key: string;
  /**
   * Join builder function.
   * @param sqb - the query builder to which the join should be appended
   */
  builder: (sqb: SelectQueryBuilder<any, any, any>) => SelectQueryBuilder<any, any, any>;
}
