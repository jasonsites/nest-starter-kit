import { ContextService } from 'src/packages/context';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Transaction } from 'kysely';
import { DB, Database } from 'src/database';
import { FilterManagerProvider, normalizePageTotal } from 'src/modules/common';

import type { FilterManagerConstructor } from './filters';
import { BookQueryCollectionNormalized } from '../../interfaces';
import { BookEntityModel } from '../interfaces';

/**
 * Always use the caller's client/transaction and verified tenant.
 */
@Injectable()
export class BookSelector {
  private readonly logger = new Logger(BookSelector.name);

  constructor(
    private readonly context: ContextService,
    @Inject(FilterManagerProvider) private readonly filterManagerConstructor: FilterManagerConstructor,
  ) { }

  async selectOne(client: Database | Transaction<DB>, { id }: { id: string }): Promise<BookEntityModel | undefined> {
    const record = await client.selectFrom('book')
      .where('book.tenant_id', '=', this.context.getTenantId())
      .where('book.status', '=', 'active')
      .where('book.id', '=', id)
      .selectAll('book').executeTakeFirst();
    return record ? { record } : undefined;
  }

  async selectPage(client: Database | Transaction<DB>, { query }: { query: BookQueryCollectionNormalized }): Promise<{
    entityModels: BookEntityModel[];
    total: number;
  }> {
    const { filter, page: { limit, offset }, sort } = query;
    const filterManager = this.filterManagerConstructor(filter);
    // Apply tenant and filter predicates once, before deriving rows and count.
    const matching = filterManager.applyFilters(client.selectFrom('book')
      .where('book.tenant_id', '=', this.context.getTenantId())
      .where('book.status', '=', 'active'));
    let dataQuery = matching.selectAll('book');
    for (const entry of sort) {
      for (const [field, direction] of Object.entries(entry)) {
        dataQuery = dataQuery.orderBy(field as 'created_on' | 'modified_on', direction);
      }
    }
    // Final unique key stabilizes ties, including explicitly empty sort input.
    dataQuery = dataQuery.orderBy('book.id', 'asc').limit(limit).offset(offset);
    this.logger.debug(() => dataQuery.compile().sql);
    const records = await dataQuery.execute();

    const totalQuery = matching.select(client.fn.countAll<string>().as('total'));
    this.logger.debug(() => totalQuery.compile().sql);
    const { total } = await totalQuery.executeTakeFirstOrThrow();
    return { entityModels: records.map((record) => ({ record })), total: normalizePageTotal(total) };
  }
}
