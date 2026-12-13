import { PageQueryWithTotal, ResponseQueryListPartial, SortQuery } from 'src/modules/common';

export function responseQueryListPartial(params: {
  models: any[],
  page?: PageQueryWithTotal,
  sort?: SortQuery,
}): ResponseQueryListPartial {
  const { models, page, sort } = params;

  const query = <ResponseQueryListPartial>{
    page: {
      limit: 20,
      offset: 0,
      total: models ? models.length : 1,
    },
    sort: [{ modified_on: 'desc' }],
  };

  if (page) query.page = page;
  if (sort) query.sort = sort;

  return query;
}
