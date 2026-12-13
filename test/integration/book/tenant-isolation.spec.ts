import { INestApplication } from '@nestjs/common';
import { Database } from 'src/database';
import { BookRepository } from 'src/modules/book/repository';
import request from 'supertest';
import { BookDTORequestCreateFX, BookDTORequestPatchFX, BookRecordFX, ContextDataFX } from 'test/fixtures';
import { TestHarness } from 'test/harness/harness';
import { uuidv7 } from 'uuidv7';

describe('[Integration] Book tenant isolation', () => {
  let app: INestApplication;
  let client: Database;
  let repository: BookRepository;
  let resourceID: string;
  let foreignID: string;
  const harness = new TestHarness();
  const { headers, context: { tenantID } } = harness;
  const foreignTenantID = uuidv7();
  const foreignContext = new ContextDataFX().tenantID(foreignTenantID).build();
  const foreignHeaders = harness.headersFor(foreignContext);
  const rows = () => client.selectFrom('book').selectAll()
    .where('id', 'in', [resourceID, foreignID]).orderBy('id').execute();

  beforeAll(async () => {
    await harness.initialize();
    app = harness.app;
    client = harness.db;
    repository = app.get(BookRepository);
    const own = await client.insertInto('book').values(new BookRecordFX().tenantID(tenantID).build())
      .returning('id').executeTakeFirstOrThrow();
    const foreign = await client.insertInto('book').values(new BookRecordFX().tenantID(foreignTenantID).build())
      .returning('id').executeTakeFirstOrThrow();
    resourceID = own.id;
    foreignID = foreign.id;
  });
  afterEach(() => harness.reset());
  afterAll(async () => { await harness.shutdown(); });

  it.each(['get', 'patch', 'delete'] as const)('%s cannot access another tenant or change its data', async (method) => {
    const before = await rows();
    const call = request(app.getHttpServer())[method](`/domain/books/${foreignID}`).set(headers);
    if (method === 'patch') call.send(new BookDTORequestPatchFX().id(foreignID).build());
    await call.expect(404);
    expect(await rows()).toEqual(before);
  });

  it('lists only the current tenant in records and totals', async () => {
    const count = await client.selectFrom('book').select(({ fn }) => fn.countAll().as('n'))
      .where('tenant_id', '=', tenantID).executeTakeFirstOrThrow();
    const response = await request(app.getHttpServer()).get('/domain/books').set(headers).expect(200);
    expect(response.body.data.map((item: { id: string }) => item.id)).toEqual([resourceID]);
    expect(response.body.meta.page.total).toBe(Number(count.n));
  });

  it('identity failure does not call the repository', async () => {
    const read = vi.spyOn(repository, 'list');
    await request(app.getHttpServer()).get('/domain/books').expect(401);
    expect(read).not.toHaveBeenCalled();
  });

  it('rejects tenant overrides in requests without changing either tenant', async () => {
    const before = await client.selectFrom('book').selectAll()
      .where('tenant_id', 'in', [tenantID, foreignTenantID]).orderBy('id').execute();
    const forged = { tenant_id: foreignTenantID };
    const { data } = new BookDTORequestCreateFX().build();
    const attributes = { ...data.attributes, ...forged };
    await request(app.getHttpServer()).post('/domain/books').set(headers)
      .send({ data: { ...data, attributes } }).expect(400);
    await request(app.getHttpServer()).patch(`/domain/books/${resourceID}`).set(headers)
      .send({ data: { ...data, id: resourceID, attributes } }).expect(400);
    await request(app.getHttpServer()).get('/domain/books').set(headers).query(forged).expect(400);
    expect(await client.selectFrom('book').selectAll()
      .where('tenant_id', 'in', [tenantID, foreignTenantID]).orderBy('id').execute()).toEqual(before);
  });

  it('ignores untrusted identity headers on inserts and audits the signed user', async () => {
    const response = await request(app.getHttpServer()).post('/domain/books').set(headers)
      .set('X-Tenant-Id', foreignTenantID).set('X-User-Id', uuidv7())
      .send(new BookDTORequestCreateFX().build()).expect(201);
    const { id } = response.body.data;
    const row = await client.selectFrom('book').selectAll().where('id', '=', id).executeTakeFirstOrThrow();
    expect(row.tenant_id).toBe(tenantID);
    expect(row.created_context).toEqual({ user_id: harness.context.userID });
    await request(app.getHttpServer()).get(`/domain/books/${id}`).set(foreignHeaders).expect(404);
    await request(app.getHttpServer()).delete(`/domain/books/${id}`).set(headers).expect(204);
    await request(app.getHttpServer()).get(`/domain/books/${id}`).set(headers).expect(404);
  });

  it('hides deleted rows from reads, totals and writes', async () => {
    const id = uuidv7();
    await client.insertInto('book').values(new BookRecordFX().tenantID(tenantID).id(id).status('deleted').build()).execute();
    await request(app.getHttpServer()).get(`/domain/books/${id}`).set(headers).expect(404);
    await request(app.getHttpServer()).delete(`/domain/books/${id}`).set(headers).expect(404);
    await request(app.getHttpServer()).patch(`/domain/books/${id}`).set(headers)
      .send(new BookDTORequestPatchFX().id(id).build()).expect(404);
    const response = await request(app.getHttpServer()).get('/domain/books').set(headers).expect(200);
    expect(response.body.meta.page.total).toBe(1);
    expect(response.body.data[0].id).toBe(resourceID);
  });

  it('verifies each request token instead of reusing the harness identity', async () => {
    const list = (identityHeaders: Record<string, string>) =>
      request(app.getHttpServer()).get('/domain/books?page[limit]=1').set(identityHeaders).expect(200);
    const [own, foreign] = await Promise.all([list(headers), list(foreignHeaders)]);
    expect(own.body.data.map(({ id }: { id: string }) => id)).toEqual([resourceID]);
    expect(foreign.body.data.map(({ id }: { id: string }) => id)).toEqual([foreignID]);
    expect(own.body.meta.page.total).toBe(1);
    expect(foreign.body.meta.page.total).toBe(1);
    await request(app.getHttpServer()).get('/domain/books')
      .set({ ...headers, cookie: 'nsk_session=not-a-jwt' }).expect(401);
    expect((await list(headers)).body.data.map(({ id }: { id: string }) => id)).toEqual([resourceID]);
  });

  it('reset restores database spies without resetting persisted fixtures', async () => {
    const before = await rows();
    vi.spyOn(client, 'selectFrom').mockImplementation(() => { throw new Error('temporary failure'); });
    harness.reset();
    expect(await rows()).toEqual(before);
    expect(before).toHaveLength(2);
  });
});
