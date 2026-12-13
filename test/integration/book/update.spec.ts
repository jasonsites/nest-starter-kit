import { HttpStatus, INestApplication } from '@nestjs/common';
import { TransactionBuilder } from 'kysely';
import { DB, Database } from 'src/database';
import { BookEntityModel } from 'src/modules/book/repository';
import request from 'supertest';
import { assertResponseUpdate } from 'test/assertions/book/response';
import { BookDTORequestPatchFX, BookRecordFX } from 'test/fixtures';
import { TestHarness } from 'test/harness/harness';
import { uuidv7 } from 'uuidv7';

describe('[Integration] book update', () => {
  let app: INestApplication;
  let client: Database;
  let model: BookEntityModel;
  let resourceID: string;

  const harness = new TestHarness();
  const { context, headers } = harness;
  const { tenantID } = context;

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

    model = { record };
  });

  afterEach(() => harness.reset());

  afterAll(async () => {
    await harness.shutdown();
  });

  it('[PATCH] book update fails on invalid resource (data)', () => {
    return request(app.getHttpServer())
      .patch(`/domain/books/${resourceID}`)
      .set(headers)
      .send({ data: 'invalid' })
      .expect(HttpStatus.BAD_REQUEST);
  });

  it('[PATCH] book update fails on request path/resource id mismatch', () => {
    const dto = new BookDTORequestPatchFX().id(resourceID).build();

    return request(app.getHttpServer())
      .patch(`/domain/books/${uuidv7()}`)
      .set(headers)
      .send(dto)
      .expect(HttpStatus.BAD_REQUEST);
  });

  it('[PATCH] book update fails on resource not found', () => {
    const randomID = uuidv7();
    const dto = new BookDTORequestPatchFX().id(randomID).build();

    return request(app.getHttpServer())
      .patch(`/domain/books/${randomID}`)
      .set(headers)
      .send(dto)
      .expect(HttpStatus.NOT_FOUND);
  });

  it('[PATCH] book update fails on db client exception', () => {
    const dto = new BookDTORequestPatchFX().id(resourceID).build();

    vi.spyOn(client, 'transaction').mockImplementationOnce(() => {
      return {
        execute: vi.fn().mockImplementation(() => { throw new Error('client exception'); }),
      } as unknown as TransactionBuilder<DB>;
    });

    return request(app.getHttpServer())
      .patch(`/domain/books/${resourceID}`)
      .set(headers)
      .send(dto)
      .expect(HttpStatus.INTERNAL_SERVER_ERROR);
  });

  it('[PATCH] book update succeeds', () => {
    const dto = new BookDTORequestPatchFX().id(resourceID).build();

    return request(app.getHttpServer())
      .patch(`/domain/books/${resourceID}`)
      .set(headers)
      .send(dto)
      .expect(HttpStatus.OK)
      .expect(({ body: actual }) => assertResponseUpdate({ actual, expected: { context, dto, model } }));
  });
});
