import { ContextService } from 'src/packages/context';
import { Inject, Injectable } from '@nestjs/common';
import { SelectQueryBuilder, sql } from 'kysely';

import type { FilterDefinition, FilterMap, FilterOperator, FilterSet } from './interfaces';

export const FilterManagerConfig = Symbol('FILTER_MANAGER_CONFIG');

@Injectable()
export class FilterManager<DB, TB extends keyof DB, K extends string> {

  constructor(
    @Inject(ContextService) private readonly context: ContextService,
    @Inject(FilterManagerConfig) private readonly config: FilterMap<K>,
    private readonly filters: FilterSet<K>,
  ) { }

  applyFilters<O>(query: SelectQueryBuilder<DB, TB, O>): SelectQueryBuilder<DB, TB, O> {
    const joinSet = new Set<string>();

    for (const [filter, filterEntry] of Object.entries(this.filters)) {
      if (filterEntry === undefined) continue;
      const definition: FilterDefinition = this.config[filter as K];
      for (const [operator, value] of Object.entries(filterEntry as K)) {
        if (value === undefined) continue;
        const op = operator as FilterOperator;
        query = this.applyJoins(query, { definition, joinSet, op, value });
        query = this.applyFilter(query, { definition, op, value });
      }
    }

    return query;
  }

  private applyFilter<O>(
    query: SelectQueryBuilder<DB, TB, O>,
    params: {
      definition: FilterDefinition,
      op: FilterOperator,
      value: any,
    }): SelectQueryBuilder<DB, TB, O> {
    const { definition, op, value } = params;

    if (definition.predicate) return definition.predicate(query, op, value);

    const fieldRef = sql.ref(definition.field);

    if (value === null) {
      if (op === 'eq') return query.where(fieldRef, 'is', null);
      if (op === 'neq') return query.where(fieldRef, 'is not', null);
    }

    switch (op) {
      case 'eq': { return query.where(fieldRef, '=', value); }
      case 'neq': { return query.where(fieldRef, '!=', value); }
      case 'ilike': { return query.where(fieldRef, 'ilike', `%${value}%`); }
      case 'nilike': { return query.where(fieldRef, 'not ilike', `%${value}%`); }
      case 'gt': { return query.where(fieldRef, '>', value); }
      case 'gte': { return query.where(fieldRef, '>=', value); }
      case 'lt': { return query.where(fieldRef, '<', value); }
      case 'lte': { return query.where(fieldRef, '<=', value); }
      case 'in': {
        return (Array.isArray(value) && value.length === 1)
          ? query.where(fieldRef, '=', value[0])
          : query.where(fieldRef, 'in', value);
      }
      case 'nin': {
        return (Array.isArray(value) && value.length === 1)
          ? query.where(fieldRef, '!=', value[0])
          : query.where(fieldRef, 'not in', value);
      }
      case 'nexists': { return query.where(fieldRef, 'is', null); }
      default: { throw new Error(`Unsupported operator: '${op}'`); }
    }
  }

  private applyJoins<O>(query: SelectQueryBuilder<DB, TB, O>, params: {
    definition: FilterDefinition,
    joinSet: Set<string>,
    op: FilterOperator,
    value: any,
  }): SelectQueryBuilder<DB, TB, O> {
    const { definition, joinSet, op, value } = params;
    const { configuration } = definition;

    if (configuration) {
      const { joins } = configuration({ ctx: this.context, op, value });

      for (const join of joins) {
        if (!joinSet.has(join.key)) {
          joinSet.add(join.key);
          query = join.builder(query);
        }
      }
    }

    return query;
  }
}
