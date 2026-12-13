import { HttpStatus } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Database } from 'src/database';
import { BookEntityModel } from 'src/modules/book/repository';
import { ResponseQueryListPartial, SortQuery } from 'src/modules/common';
import request from 'supertest';
import { assertResponseList } from 'test/assertions/book/response';
import { BookRecordFX } from 'test/fixtures';
import { TestHarness } from 'test/harness/harness';

import { responseQueryListPartial } from '../common/meta.query';

describe('[Integration] book list', () => {
  let app: NestExpressApplication;
  let client: Database;
  let listResponseMeta: ResponseQueryListPartial;
  let models: BookEntityModel[];

  const harness = new TestHarness();
  const { headers, context: { tenantID } } = harness;

  beforeAll(async () => {
    await harness.initialize();
    app = harness.app;
    client = harness.db;

    await client.transaction().execute(async (trx) => {
      models = await Promise.all(
        Array.from({ length: 3 }, async (_, index) => {
          const record = await trx
            .insertInto('book')
            .values(new BookRecordFX().tenantID(tenantID)
              .title(index < 2 ? `SK07 ${index}` : 'Other book')
              .createdOn(new Date(`2026-01-0${index + 1}T00:00:00Z`))
              .modifiedOn(new Date(`2026-02-0${index === 0 ? 1 : 2}T00:00:00Z`)).build())
            .returningAll()
            .executeTakeFirstOrThrow();

          return { record };
        }));
    });
    // A matching foreign-tenant row must affect neither records nor total.
    await client.insertInto('book').values(new BookRecordFX().title('SK07 foreign').build()).execute();

    listResponseMeta = responseQueryListPartial({ models });
  });

  afterEach(() => harness.reset());

  afterAll(async () => {
    await harness.shutdown();
  });

  it('[GET] book list fails on invalid query parameter', () => {
    return request(app.getHttpServer())
      .get('/domain/books?param=invalid')
      .set(headers)
      .expect(HttpStatus.BAD_REQUEST);
  });

  it('[GET] book list fails on db client exception', () => {
    vi.spyOn(client, 'selectFrom').mockImplementation(() => {
      throw new Error('client exception');
    });

    return request(app.getHttpServer())
      .get('/domain/books')
      .set(headers)
      .expect(HttpStatus.INTERNAL_SERVER_ERROR);
  });

  it('[GET] book list succeeds', () => {
    return request(app.getHttpServer())
      .get('/domain/books')
      .set(headers)
      .expect(HttpStatus.OK)
      .expect(({ body: actual }) => assertResponseList({ actual, expected: { listResponseMeta, models } }));
  });

  it.each([
    'filter[unknown][eq]=x', 'filter[title][bad]=x', 'filter[title][in][bad]=x',
    'page[limit]=1.5', 'page[offset]=-1', 'page[total]=2', 'sort[0][title]=asc',
    'sort[0][modified_on]=asc&sort[1][modified_on]=desc', 'sort[0][created_on]=bad',
    'sort[0][created_on]=asc&sort[0][created_on]=desc',
    'filter[title_length][eq]=null', 'filter[title_length][gt]=1.5',
    'filter[title_length][ilike]=2', 'filter[title_length][eq]=-1',
  ])('[GET] rejects unsupported or malformed bracketed query %s', async (query) => {
    await request(app.getHttpServer()).get(`/domain/books?${query}`)
      .set(headers).expect(400);
  });

  it('[GET] filters, pages and preserves ordered sorts with a numeric filtered total', async () => {
    const sort: SortQuery = [{ modified_on: 'desc' }, { created_on: 'asc' }];
    await request(app.getHttpServer())
      .get('/domain/books?filter[title][ilike]=SK07%25&page[limit]=1&page[offset]=1'
        + '&sort[0][modified_on]=desc&sort[1][created_on]=asc')
      .set(headers)
      .expect(200).expect(({ body }) => {
        assertResponseList({
          actual: body,
          expected: { models: [models[0]], listResponseMeta: { page: { limit: 1, offset: 1, total: 2 }, sort } },
        });
        expect(body.meta).not.toHaveProperty('filter');
      });
  });

  it.each([
    'filter%5Btitle%5D%5Bin%5D=SK07%200&filter[title][in]=Other%20book',
    'filter[title][in][]=SK07%200&filter[title][in][]=Other%20book',
  ])('[GET] admits membership arrays: %s', async (query) => {
    await request(app.getHttpServer())
      .get(`/domain/books?${query}&sort[0][created_on]=asc`)
      .set(headers)
      .expect(200).expect(({ body }) => assertResponseList({
        actual: body,
        expected: {
          models: [models[0], models[2]],
          listResponseMeta: { page: { limit: 20, offset: 0, total: 2 }, sort: [{ created_on: 'asc' }] },
        },
      }));
  });

  it.each([
    ['eq', 6, 2], ['neq', 10, 2], ['gt', 6, 1], ['gte', 6, 3], ['lt', 10, 2], ['lte', 6, 2],
  ])('[GET] applies predicate title_length %s to both records and total', async (operator, value, total) => {
    await request(app.getHttpServer())
      .get(`/domain/books?filter[title_length][${operator}]=${value}&page[limit]=1&sort[0][created_on]=asc`)
      .set(headers)
      .expect(200).expect(({ body }) => {
        const expected = operator === 'gt' ? models[2] : models[0];
        assertResponseList({
          actual: body, expected: {
            models: [expected],
            listResponseMeta: { page: { limit: 1, offset: 0, total }, sort: [{ created_on: 'asc' }] },
          },
        });
      });
  });

  it.each([
    ['eq', 'SK07%200', [0]],
    ['neq', 'Other%20book', [0, 1]],
    ['nin', 'Other%20book&filter[title][nin]=absent', [0, 1]],
    ['in', 'Other%20book', [2]],
    ['in', 'SK07%200,Other%20book', []],
    ['nilike', 'SK07%25', [2]],
  ])('[GET] applies the documented %s title operator', async (operator, value, indices) => {
    await request(app.getHttpServer())
      .get(`/domain/books?filter[title][${operator}]=${value}&sort[0][created_on]=asc`)
      .set(headers)
      .expect(200).expect(({ body }) => {
        assertResponseList({
          actual: body, expected: {
            models: indices.map((index) => models[index]),
            listResponseMeta: {
              page: { limit: 20, offset: 0, total: indices.length }, sort: [{ created_on: 'asc' }],
            },
          },
        });
        expect(body.data.map(({ id }: { id: string }) => id)).toEqual(indices.map((index) => models[index].record.id));
      });
  });

  it('[GET] retains multi-key entries with historical schema-defined field priority', async () => {
    await request(app.getHttpServer())
      .get('/domain/books?sort[0][modified_on]=asc&sort[0][created_on]=desc')
      .set(headers)
      .expect(200).expect(({ body }) => {
        const expectedIDs = [models[2], models[1], models[0]].map(({ record }) => record.id);
        expect(body.data.map(({ id }: { id: string }) => id)).toEqual(expectedIDs);
        expect(body.meta.sort).toEqual([{ modified_on: 'asc', created_on: 'desc' }]);
        expect(Object.keys(body.meta.sort[0])).toEqual(['created_on', 'modified_on']);
      });
  });

  it('[GET] honors sort priority when primary and secondary timestamps conflict', async () => {
    await request(app.getHttpServer())
      .get('/domain/books?sort[0][modified_on]=desc&sort[1][created_on]=asc')
      .set(headers)
      .expect(200).expect(({ body }) => {
        const expectedIDs = [models[1], models[2], models[0]].map(({ record }) => record.id);
        expect(body.data.map(({ id }: { id: string }) => id)).toEqual(expectedIDs);
        expect(body.meta.sort).toEqual([{ modified_on: 'desc' }, { created_on: 'asc' }]);
      });
  });

  it.each([
    ['filter[title][eq]=absent', 0],
    ['filter[title][ilike]=SK07%25&page[offset]=100', 2],
  ])('[GET] returns valid empty collections for %s', async (query, total) => {
    await request(app.getHttpServer()).get(`/domain/books?${query}`)
      .set(headers)
      .expect(200).expect(({ body }) => assertResponseList({
        actual: body, expected: {
          models: [],
          listResponseMeta: {
            page: { limit: 20, offset: total ? 100 : 0, total }, sort: [{ modified_on: 'desc' }],
          },
        },
      }));
  });
});
