import { ContextService } from 'src/packages/context';
import { Test, TestingModule } from '@nestjs/testing';
import { PostgresDialect } from 'kysely';
import { Pool } from 'pg';
import configuration from 'src/config/configuration';
import { Database } from 'src/database';
import { collectionQuerySchema } from 'src/modules/book/interfaces';
import { providers } from 'src/modules/book/repository/providers';
import { BookSelector } from 'src/modules/book/repository/selector/selector';
import { PostgresClientProvider } from 'src/packages/kysely';
import { BookRecordFx, ContextDataFx } from 'test/fixtures';
import * as mock from 'test/mocks';
import { uuidv7 } from 'uuidv7';

describe('[Integration] Book selector', () => {
  const tenantId = uuidv7();
  const foreignTenantId = uuidv7();
  const context = new mock.ContextService(new ContextDataFx().tenantId(tenantId).build());
  const pool = new Pool(configuration().postgres.options.connection);
  const client = new Database({ dialect: new PostgresDialect({ pool }) });
  const ids = [uuidv7(), uuidv7(), uuidv7()].sort();
  const foreignId = uuidv7();
  let module: TestingModule;
  let selector: BookSelector;

  beforeAll(async () => {
    module = await Test.createTestingModule({
      providers: [ContextService, { provide: PostgresClientProvider, useValue: client }, ...providers],
    }).overrideProvider(ContextService).useValue(context).compile();
    selector = module.get(BookSelector);
    await client.insertInto('book').values([
      ...ids.map((id) => ({
        ...new BookRecordFx().tenantId(tenantId).title('Dune').build(),
        id, created_on: new Date('2026-01-01'), modified_on: new Date('2026-01-01'),
      })),
      { ...new BookRecordFx().tenantId(foreignTenantId).title('Dune').build(), id: foreignId },
    ]).execute();
  });

  afterAll(async () => {
    await client.deleteFrom('book').where('tenant_id', 'in', [tenantId, foreignTenantId]).execute();
    await module?.close();
    await client.destroy();
  });

  it('returns entity models and never retrieves another tenant by id', async () => {
    expect((await selector.selectOne(client, { id: ids[0] }))?.record.id).toBe(ids[0]);
    expect(await selector.selectOne(client, { id: foreignId })).toBeUndefined();
    expect(await selector.selectOne(client, { id: uuidv7() })).toBeUndefined();
  });

  it.each([undefined, [], [{ modified_on: 'desc' }]])('stabilizes tied and empty sorts across pages: %j', async (sort) => {
    const first = await selector.selectPage(client, {
      query: collectionQuerySchema.parse({ sort, page: { limit: 1 } }),
    });
    const second = await selector.selectPage(client, {
      query: collectionQuerySchema.parse({ sort, page: { limit: 1, offset: 1 } }),
    });
    expect(first.entityModels.map(({ record }) => record.id)).toEqual([ids[0]]);
    expect(second.entityModels.map(({ record }) => record.id)).toEqual([ids[1]]);
    expect(first.total).toBe(3);
    expect(second.total).toBe(3);
    expect(typeof first.total).toBe('number');
  });

  it.each([0, 100])('shares field and predicate constraints with unpaged counts at offset %s', async (offset) => {
    const result = await selector.selectPage(client, {
      query: collectionQuerySchema.parse({
        filter: { title: { eq: 'Dune' }, title_length: { gte: '4', lt: '5' } },
        page: { limit: 1, offset },
      }),
    });
    expect(result.entityModels.map(({ record }) => record.id)).toEqual(offset ? [] : [ids[0]]);
    expect(result.total).toBe(3);
    const empty = await selector.selectPage(client, {
      query: collectionQuerySchema.parse({ filter: { title_length: { gt: '4' } } }),
    });
    expect(empty).toEqual({ entityModels: [], total: 0 });
  });

  it('uses the caller transaction for detail, page and count, with no leaked writes after rollback', async () => {
    const id = uuidv7();
    const rollback = new Error('intentional selector test rollback');
    await expect(client.transaction().execute(async (trx) => {
      await trx.insertInto('book').values({ ...new BookRecordFx().tenantId(tenantId).title('Uncommitted').build(), id }).execute();
      expect((await selector.selectOne(trx, { id }))?.record.title).toBe('Uncommitted');
      expect(await selector.selectOne(client, { id })).toBeUndefined();
      expect(await selector.selectOne(trx, { id: foreignId })).toBeUndefined();
      const query = collectionQuerySchema.parse({
        filter: { title: { eq: 'Uncommitted' }, title_length: { eq: '11' } },
      });
      const inside = await selector.selectPage(trx, { query });
      expect(inside.entityModels.map(({ record }) => record.id)).toEqual([id]);
      expect(inside.total).toBe(1);
      expect(await selector.selectPage(client, { query })).toEqual({ entityModels: [], total: 0 });
      throw rollback;
    })).rejects.toBe(rollback);
    expect(await selector.selectOne(client, { id })).toBeUndefined();
  });
});
