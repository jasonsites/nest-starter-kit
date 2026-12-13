import { ContextService } from 'src/packages/context';
import { Test } from '@nestjs/testing';
import { Kysely, PostgresDialect, sql } from 'kysely';
import { Pool } from 'pg';
import configuration from 'src/config/configuration';
import { FilterManager, FilterMap, FilterSet } from 'src/modules/common';
import { ContextDataFx } from 'test/fixtures';
import * as mock from 'test/mocks';

type DB = { sk09_filter_values: { id: number; tenant: string; score: number | null; label: string | null } };
type Key = 'score' | 'label' | 'double_score';

describe('[Integration] reusable nullable and predicate filters', () => {
  const pool = new Pool(configuration().postgres.options.connection);
  const client = new Kysely<DB>({ dialect: new PostgresDialect({ pool }) });
  const config: FilterMap<Key> = {
    score: { field: 'sk09_filter_values.score' },
    label: { field: 'sk09_filter_values.label' },
    double_score: {
      predicate: (query, op, value) => {
        if (op !== 'gt') throw new Error('Expected gt');
        return query.where(sql<number>`score * 2`, '>', value);
      },
    },
  };
  let ctx: ContextService;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      providers: [{ provide: ContextService, useValue: new mock.ContextService(new ContextDataFx().build()) }],
    }).compile();
    ctx = module.get(ContextService);
    await module.close();
  });
  afterAll(async () => { await client.destroy(); });

  it.each([
    [{ score: { eq: null } }, [1]],
    [{ score: { neq: null } }, [2, 3]],
    [{ score: { nexists: true } }, [1]],
    [{ label: { eq: null } }, [1]],
    [{ label: { neq: null } }, [2, 3]],
    [{ score: { gte: 0, lt: 2 } }, [2]],
    [{ score: { eq: 0 } }, [2]],
    [{ double_score: { gt: 1 }, score: { neq: null } }, [3]],
  ] as Array<[FilterSet<Key>, number[]]>)('agrees on nullable/predicate rows and counts: %j', async (filters, ids) => {
    // A transaction-local table proves SQL behavior without changing migrations,
    // historical fixtures, Book nullability, or any shared database table.
    await client.transaction().execute(async (trx) => {
      await sql`create temporary table sk09_filter_values
        (id integer, tenant text, score integer, label text) on commit drop`.execute(trx);
      await trx.insertInto('sk09_filter_values').values([
        { id: 1, tenant: 'own', score: null, label: null },
        { id: 2, tenant: 'own', score: 0, label: 'zero' },
        { id: 3, tenant: 'own', score: 2, label: 'two' },
        { id: 4, tenant: 'foreign', score: null, label: null },
        { id: 5, tenant: 'foreign', score: 2, label: 'two' },
      ]).execute();
      const matching = new FilterManager<DB, 'sk09_filter_values', Key>(ctx, config, filters)
        .applyFilters(trx.selectFrom('sk09_filter_values').where('tenant', '=', 'own'));
      const records = await matching.selectAll().orderBy('id').execute();
      const count = await matching.select(trx.fn.countAll<string>().as('total')).executeTakeFirstOrThrow();
      expect(records.map(({ id }) => id)).toEqual(ids);
      expect(Number(count.total)).toBe(ids.length);
      expect(await matching.selectAll().offset(100).limit(1).execute()).toEqual([]);
    });
  });
});
