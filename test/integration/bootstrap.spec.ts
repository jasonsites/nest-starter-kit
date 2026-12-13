import { JwtService } from '@nestjs/jwt';
import { HEADER, SESSION_COOKIE } from 'src/http/constants';
import { sessionOptions } from 'src/http/session';
import { BookRepository } from 'src/modules/book/repository';
import { ContextService } from 'src/packages/context';
import request from 'supertest';
import { BookDtoRequestCreateFx, ContextDataFx } from 'test/fixtures';
import { TestHarness } from 'test/harness/harness';
import { uuidv7 } from 'uuidv7';

describe('[Integration] verified session boundary', () => {
  const harness = new TestHarness();
  const { headers, context } = harness;
  const jwt = new JwtService({ secret: process.env.SESSION_SECRET });
  const claims = {
    sub: context.userId, tenant_id: context.tenantId, iss: 'nsk', aud: 'nsk-api',
    exp: Math.floor(Date.now() / 1000) + 300,
  };
  const http = () => request(harness.app.getHttpServer());

  beforeAll(() => harness.initialize());
  afterEach(() => harness.reset());
  afterAll(() => harness.shutdown());

  it.each([
    ['get', '/'], ['get', '/health'], ['get', '/docs'], ['get', '/docs/'],
    ['get', '/docs-json'], ['get', '/docs-yaml'], ['get', '/docs/swagger-ui-init.js'],
    ['get', '/docs/swagger-ui.css'], ['get', '/domain/books'], ['post', '/domain/books'],
    ['get', `/domain/books/${uuidv7()}`], ['patch', `/domain/books/${uuidv7()}`],
    ['delete', `/domain/books/${uuidv7()}`], ['options', '/domain/books'],
  ] as const)('requires a verified tenant for %s %s', async (method, path) => {
    const missing = await http()[method](path).expect(401);
    expect(missing.body.errors[0].title).toBe('UnauthorizedError');
    const invalid = jwt.sign({ ...claims, tenant_id: 'unknown' });
    await http()[method](path).set('Cookie', `${SESSION_COOKIE}=${invalid}`).expect(401);
  });

  it('rejects duplicate, forged, expired, incomplete and impersonating sessions', async () => {
    const tokens = [
      jwt.sign(claims, { secret: 'another-key' }),
      jwt.sign(claims, { algorithm: 'HS384' }),
      jwt.sign({ ...claims, exp: 1 }),
      jwt.sign({ iss: claims.iss, aud: claims.aud, sub: claims.sub, tenant_id: claims.tenant_id }),
      jwt.sign({ ...claims, iss: 'other' }),
      jwt.sign({ ...claims, aud: 'other' }),
      jwt.sign({ ...claims, sub: undefined }),
      jwt.sign({ ...claims, sub: 'bad' }),
      jwt.sign({ ...claims, tenant_id: undefined }),
      jwt.sign({ ...claims, impersonator_id: uuidv7() }),
    ];
    for (const token of tokens) {
      await http().get('/health').set('Cookie', `${SESSION_COOKIE}=${token}`).expect(401);
    }
    await http().get('/health').set('Cookie', `${headers.cookie}; ${headers.cookie}`).expect(401);
    expect(() => sessionOptions(undefined)).toThrow('SESSION_SECRET');
    expect(() => sessionOptions('weak')).toThrow('SESSION_SECRET');
  });

  it('serves correlated health checks and authenticated Swagger UI, assets and schema', async () => {
    const health = await http().get('/health').set(headers).expect(200);
    expect(health.body.meta.status).toBe('healthy');
    expect(health.headers[HEADER.requestId]).toBe(context.traceId);
    expect(health.headers[HEADER.responseTime]).toMatch(/^\d+ms$/);
    expect(health.headers['x-content-type-options']).toBe('nosniff');
    expect(health.headers['cache-control']).toContain('no-store');
    await http().get('/docs').set(headers).expect(200);
    await http().get('/docs/swagger-ui.css').set(headers).expect(200);
    await http().get('/docs/swagger-ui-init.js').set(headers).expect(200);
    const { body } = await http().get('/docs-json').set(headers).expect(200);
    expect(body.components.securitySchemes.cookie).toMatchObject({ in: 'cookie', name: SESSION_COOKIE });
    expect(body.security).toEqual([{ cookie: [] }]);
    expect(body.paths['/domain/books'].get.tags).toEqual(['books']);
    expect(body.paths['/domain/books/{id}'].patch).toBeDefined();
  });

  it('rejects cross-origin browser writes before the repository and permits same-origin writes', async () => {
    const create = vi.spyOn(harness.app.get(BookRepository), 'create');
    const post = () => http().post('/domain/books').set(headers).set('Host', 'localhost:9000')
      .send(new BookDtoRequestCreateFx().build());
    await post().set('Origin', 'https://example.com').expect(403);
    await post().set('Origin', 'null').expect(403);
    await post().set('Sec-Fetch-Site', 'same-site').expect(403);
    await post().set('Referer', 'http://localhost:9001/').expect(403);
    expect(create).not.toHaveBeenCalled();
    await post().set('Origin', 'http://localhost:9000').set('Sec-Fetch-Site', 'same-origin').expect(201);
  });

  it('keeps user, trace, retry key and tenant isolated across concurrent writes', async () => {
    const ctx = harness.app.get(ContextService);
    const repo = harness.app.get(BookRepository);
    const create = repo.create.bind(repo);
    vi.spyOn(repo, 'create').mockImplementation(async dto => {
      const result = await create(dto);
      expect(ctx.getIdempotencyKey()).toBe(dto.data.attributes.title);
      expect(ctx.getImpersonatorId()).toBeUndefined();
      return result;
    });
    await Promise.all([context, new ContextDataFx().build()].map(async identity => {
      const key = uuidv7();
      const { body } = await http().post('/domain/books').set(harness.headersFor(identity))
        .set('Idempotency-Key', key).send(new BookDtoRequestCreateFx().title(key).build()).expect(201);
      expect(body.data.attributes.tenant_id).toBe(identity.tenantId);
      expect(body.data.meta.created_context).toEqual({ user_id: identity.userId });
      expect(body.data.meta.modified_context).toEqual({ trace_id: identity.traceId, user_id: identity.userId });
    }));
    expect(ctx.getTenantIdUnsafe()).toBeUndefined();
  });
});
