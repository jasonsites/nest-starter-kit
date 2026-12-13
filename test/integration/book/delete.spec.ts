import { HttpStatus, INestApplication } from '@nestjs/common';
import { Database } from 'src/database';
import request from 'supertest';
import { BookRecordFX } from 'test/fixtures';
import { TestHarness } from 'test/harness/harness';
import { uuidv7 } from 'uuidv7';

describe('[Integration] book delete', () => {
  let app: INestApplication;
  let client: Database;
  let resourceID: string;

  const harness = new TestHarness();
  const { headers, context: { tenantID } } = harness;

  beforeAll(async () => {
    await harness.initialize();
    app = harness.app;
    client = harness.db;

    const record = await client
      .insertInto('book')
      .values(new BookRecordFX().tenantID(tenantID).build())
      .returningAll()
      .executeTakeFirstOrThrow();

    resourceID = record.id;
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
      .delete(`/domain/books/${resourceID}`)
      .set(headers)
      .expect(HttpStatus.INTERNAL_SERVER_ERROR);
  });

  it('[DELETE] book delete succeeds', async () => {
    await request(app.getHttpServer())
      .delete(`/domain/books/${resourceID}`)
      .set(headers)
      .expect(HttpStatus.NO_CONTENT);

    const [actual] = await client
      .selectFrom('book')
      .where('id', '=', resourceID)
      .where('tenant_id', '=', tenantID)
      .selectAll()
      .execute();

    expect(actual).toBeUndefined();
  });
});
