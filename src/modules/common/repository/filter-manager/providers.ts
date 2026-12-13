import { ContextService } from 'src/packages/context';
import { Provider } from '@nestjs/common';

import { FilterManager, FilterManagerConfig } from './filter-manager';
import { FilterMap, FilterSet } from './interfaces';

export const FilterManagerProvider = Symbol('FILTER_MANAGER_PROVIDER');

/**
 * Create a FilterManager provider.
 * This allows for creating a FilterManager subclass with a unique configuration per module.
 */
export function createFilterManagerProvider<DB, TB extends keyof DB, K extends string>(
  FM: new (context: ContextService, config: FilterMap<K>, filters: FilterSet<K>) => FilterManager<DB, TB, K>,
): Provider {
  return {
    provide: FilterManagerProvider,
    useFactory: (context: ContextService, config: FilterMap<K>) => {
      return (filters: FilterSet<K>) => new FM(context, config, filters);
    },
    inject: [ContextService, FilterManagerConfig],
  };
}
