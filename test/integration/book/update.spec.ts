import { HttpStatus, INestApplication } from '@nestjs/common';
import { TransactionBuilder } from 'kysely';
import { DB, Database } from 'src/database';
import { BookEntityModel } from 'src/modules/book/repository';
import request from 'supertest';
import { assertResponseUpdate } from 'test/assertions/book/response';
import { BookDtoRequestPatchFx, BookRecordFx } from 'test/fixtures';
import { TestHarness } from 'test/harness/harness';
import { uuidv7 } from 'uuidv7';

describe('[Integration] book update', () => {
  let app: INestApplication;
  let client: Database;
  let model: BookEntityModel;
  let resourceId: string;

  const harness = new TestHarness();
  const { context, headers } = harness;
  const { tenantId } = context;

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

  it('[PATCH] book update fails on invalid resource (data)', () => {
    return request(app.getHttpServer())
      .patch(`/domain/books/${resourceId}`)
      .set(headers)
      .send({ data: 'invalid' })
      .expect(HttpStatus.BAD_REQUEST);
  });

  it('[PATCH] book update fails on request path/resource id mismatch', () => {
    const dto = new BookDtoRequestPatchFx().id(resourceId).build();

    return request(app.getHttpServer())
      .patch(`/domain/books/${uuidv7()}`)
      .set(headers)
      .send(dto)
      .expect(HttpStatus.BAD_REQUEST);
  });

  it('[PATCH] book update fails on resource not found', () => {
    const randomId = uuidv7();
    const dto = new BookDtoRequestPatchFx().id(randomId).build();

    return request(app.getHttpServer())
      .patch(`/domain/books/${randomId}`)
      .set(headers)
      .send(dto)
      .expect(HttpStatus.NOT_FOUND);
  });

  it('[PATCH] book update fails on db client exception', () => {
    const dto = new BookDtoRequestPatchFx().id(resourceId).build();

    vi.spyOn(client, 'transaction').mockImplementationOnce(() => {
      return {
        execute: vi.fn().mockImplementation(() => { throw new Error('client exception'); }),
      } as unknown as TransactionBuilder<DB>;
    });

    return request(app.getHttpServer())
      .patch(`/domain/books/${resourceId}`)
      .set(headers)
      .send(dto)
      .expect(HttpStatus.INTERNAL_SERVER_ERROR);
  });

  it('[PATCH] book update succeeds', () => {
    const dto = new BookDtoRequestPatchFx().id(resourceId).build();

    return request(app.getHttpServer())
      .patch(`/domain/books/${resourceId}`)
      .set(headers)
      .send(dto)
      .expect(HttpStatus.OK)
      .expect(({ body: actual }) => assertResponseUpdate({ actual, expected: { context, dto, model } }));
  });
});
