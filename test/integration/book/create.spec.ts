import { HttpStatus, INestApplication } from '@nestjs/common';
import { Database } from 'src/database';
import request from 'supertest';
import { assertResponseCreate } from 'test/assertions/book/response';
import { BookDtoRequestCreateFx } from 'test/fixtures';
import { TestHarness } from 'test/harness/harness';

describe('[Integration] book create', () => {
  let app: INestApplication;
  let client: Database;

  const harness = new TestHarness();
  const { context, headers } = harness;

  beforeAll(async () => {
    await harness.initialize();
    app = harness.app;
    client = harness.db;
  });

  afterEach(() => harness.reset());

  afterAll(async () => {
    await harness.shutdown();
  });

  it('[POST] book create fails on invalid request payload', () => {
    return request(app.getHttpServer())
      .post('/domain/books')
      .set(headers)
      .send({ data: 'invalid' })
      .expect(HttpStatus.BAD_REQUEST);
  });

  it('[POST] book create fails on db client exception', () => {
    const dto = new BookDtoRequestCreateFx().build();

    vi.spyOn(client, 'insertInto').mockImplementation(() => {
      throw new Error('client exception');
    });

    return request(app.getHttpServer())
      .post('/domain/books')
      .set(headers)
      .send(dto)
      .expect(HttpStatus.INTERNAL_SERVER_ERROR);
  });

  it('[POST] book create succeeds', () => {
    const dto = new BookDtoRequestCreateFx().build();

    return request(app.getHttpServer())
      .post('/domain/books')
      .set(headers)
      .send(dto)
      .expect(HttpStatus.CREATED)
      .expect(({ body: actual }) => assertResponseCreate({ actual, expected: { context, dto } }));
  });
});
