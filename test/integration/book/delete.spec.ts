import { HttpStatus, INestApplication } from '@nestjs/common';
import { Database } from 'src/database';
import request from 'supertest';
import { BookRecordFx } from 'test/fixtures';
import { TestHarness } from 'test/harness/harness';
import { uuidv7 } from 'uuidv7';

describe('[Integration] book delete', () => {
  let app: INestApplication;
  let client: Database;
  let resourceId: string;

  const harness = new TestHarness();
  const { headers, context: { tenantId } } = harness;

  beforeAll(async () => {
    await harness.initialize();
    app = harness.app;
    client = harness.db;

    const record = await client
      .insertInto('book')
      .values(new BookRecordFx().tenantId(tenantId).build())
      .returningAll()
      .executeTakeFirstOrThrow();

    resourceId = record.id;
  });

  afterEach(() => harness.reset());

  afterAll(async () => {
    await harness.shutdown();
  });

  it('[DELETE] book delete fails on resource not found', () => {
    return request(app.getHttpServer())
      .delete(`/domain/books/${uuidv7()}`)
      .set(headers)
      .expect(HttpStatus.NOT_FOUND);
  });

  it('[DELETE] book delete fails on db client exception', () => {
    vi.spyOn(client, 'deleteFrom').mockImplementation(() => {
      throw new Error('client exception');
    });

    return request(app.getHttpServer())
      .delete(`/domain/books/${resourceId}`)
      .set(headers)
      .expect(HttpStatus.INTERNAL_SERVER_ERROR);
  });

  it('[DELETE] book delete succeeds', async () => {
    await request(app.getHttpServer())
      .delete(`/domain/books/${resourceId}`)
      .set(headers)
      .expect(HttpStatus.NO_CONTENT);

    const [actual] = await client
      .selectFrom('book')
      .where('id', '=', resourceId)
      .where('tenant_id', '=', tenantId)
      .selectAll()
      .execute();

    expect(actual).toBeUndefined();
  });
});
