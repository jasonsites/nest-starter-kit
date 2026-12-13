import { datatype } from '../application';
import { SortQuery } from '../models';

export function appendFilterConditions<SelectQuery, FK extends string | number | symbol>(
  sq: SelectQuery,
  filter: Record<string, any>,
  filterMap: Record<FK, (q: SelectQuery, v: any) => SelectQuery>
): SelectQuery {
  Object.entries(filter).forEach(([k, v]: [k: any, v: any]) => {
    if (filterMap[k as FK]) sq = filterMap[k as FK](sq, v);
  });

  return sq;
}

export function appendSortConditions(sq: any, sort: SortQuery) {
  sort.forEach((entry) => {
    Object.entries(entry).forEach((elem) => {
      const [attr, direction] = elem;
      sq = sq.orderBy(attr, direction);
    });
  });

  return sq;
}

export function interpolateSql(compiled: { sql: string; parameters: ReadonlyArray<unknown> }) {
  const { sql, parameters } = compiled;

  const interpolated = sql.replace(/"/g, '').replace(/\$\d+/g, (match) => {
    const val = parameters[parseInt(match.slice(1)) - 1];
    return ['date', 'string'].includes(datatype(val)) ? `'${val}'` : `${val}`;
  });

  return interpolated.endsWith(';') ? interpolated : `${interpolated};`;
}
