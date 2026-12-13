import { sql } from 'kysely';
import { DB } from 'src/database';
import { FilterManager, FilterManagerConfig, FilterMap, FilterSet, createFilterManagerProvider } from 'src/modules/common';

import { FilterKey } from '../../interfaces';

export class BookFilterManager extends FilterManager<DB, 'book', FilterKey> { }

export type FilterManagerConstructor = (filters: BookFilterSet) => BookFilterManager;
export type BookFilterMap = FilterMap<FilterKey>;
export type BookFilterSet = FilterSet<FilterKey>;

export const filterMap: BookFilterMap = {
  title: {
    field: 'book.title',
  },
  title_length: {
    predicate: (query, op, value) => {
      const length = sql<number>`char_length(${sql.ref('book.title')})`;
      switch (op) {
        case 'eq': return query.where(length, '=', value);
        case 'neq': return query.where(length, '!=', value);
        case 'gt': return query.where(length, '>', value);
        case 'gte': return query.where(length, '>=', value);
        case 'lt': return query.where(length, '<', value);
        case 'lte': return query.where(length, '<=', value);
        default: throw new Error(`Unsupported title_length operator: '${op}'`);
      }
    },
  },
};

export const filterManagerProviders = [
  { provide: FilterManagerConfig, useValue: filterMap },
  createFilterManagerProvider<DB, 'book', FilterKey>(BookFilterManager),
];
