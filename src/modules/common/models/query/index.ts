import { z } from 'zod';

import { expand } from './expand';
import { filter } from './filter';
import { page } from './page';
import { sort } from './sort';

export const query = { expand, filter, page, sort };

// query partials
export type PageQuery = z.infer<typeof page.defaultSchema>;
export type PageQueryWithTotal = z.infer<typeof page.defaultTotalSchema>;

export type SortOrderOptions = z.infer<typeof sort.orderOptionsSchema>;
export type SortEntry = z.infer<typeof sort.entrySchema>;
export type SortQuery = z.infer<typeof sort.querySchema>;

// normalized query data
export const expandQueryPartialSchema = z.object({ expand: expand.defaultSchema });
export type NormalizedQueryExpandPartial = z.infer<typeof expandQueryPartialSchema>;

export const filterQueryPartialSchema = z.object({ filter: filter.defaultSchema });
export type NormalizedQueryFilterPartial = z.infer<typeof filterQueryPartialSchema>;

export const listQueryPartialSchema = z.object({ page: page.defaultSchema, sort: sort.querySchema });
export type NormalizedQueryListPartial = z.infer<typeof listQueryPartialSchema>;

// response query data
export type ResponseQueryListPartial = {
  page: PageQueryWithTotal;
  sort: SortQuery;
};

export type ResponseQuery = NormalizedQueryFilterPartial & ResponseQueryListPartial;
