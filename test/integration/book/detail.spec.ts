import { HttpStatus, INestApplication } from '@nestjs/common';
import { Database } from 'src/database';
import { BookEntityModel } from 'src/modules/book/repository';
import request from 'supertest';
import { assertResponseDetail } from 'test/assertions/book/response';
import { BookRecordFx } from 'test/fixtures';
import { TestHarness } from 'test/harness/harness';
import { uuidv7 } from 'uuidv7';

describe('[Integration] book detail', () => {
  let app: INestApplication;
  let client: Database;
  let model: BookEntityModel;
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

    model = { record };
  });

  afterEach(() => harness.reset());

  afterAll(async () => {
    await harness.shutdown();
  });

  it('[GET] book detail fails on resource not found', () => {
    return request(app.getHttpServer())
      .get(`/domain/books/${uuidv7()}`)
      .set(headers)
      .expect(HttpStatus.NOT_FOUND);
  });

  it('[GET] book detail fails on db client exception', () => {
    vi.spyOn(client, 'selectFrom').mockImplementation(() => {
      throw new Error('client exception');
    });

    return request(app.getHttpServer())
      .get(`/domain/books/${resourceId}`)
      .set(headers)
      .expect(HttpStatus.INTERNAL_SERVER_ERROR);
  });

  it('[GET] book detail succeeds', () => {
    return request(app.getHttpServer())
      .get(`/domain/books/${resourceId}`)
      .set(headers)
      .expect(HttpStatus.OK)
      .expect(({ body: actual }) => assertResponseDetail({ actual, expected: { model } }));
  });
});
