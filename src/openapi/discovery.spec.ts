import { Body, Controller, Get, INestApplication, Param, Post, Query } from '@nestjs/common';
import { ApiExtraModels, ApiOkResponse, ApiProperty, DocumentBuilder, OpenAPIObject, SwaggerModule, getSchemaPath } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { z } from 'zod';

import { createZodDto, createZodDtoRegistry } from './dto';

describe('unpatched Swagger discovery and native component composition', () => {
  const registry = createZodDtoRegistry();
  const sharedBase = createZodDto(z.strictObject({
    title: z.string().meta({ examples: ['Book'] }),
    nullable: z.string().nullable(),
    count: z.string().transform(Number).optional(),
  }));
  class RequestBody extends sharedBase {}
  class ResponseBody extends sharedBase {}
  class QueryDto extends createZodDto(z.object({
    search: z.string(),
    limit: z.coerce.number().default(20),
    nullable: z.string().nullable().optional(),
    nested: z.object({ value: z.string() }).optional(),
  })) {}
  class PathDto extends createZodDto(z.object({ id: z.string() })) {}
  class Items extends createZodDto(z.array(z.string())) {}
  class Unused extends createZodDto(z.object({ secret: z.string() })) {}
  class Boundary extends createZodDto(z.object({
    choice: z.union([z.string(), z.number()]),
    mixed: z.union([z.string(), z.object({ value: z.number() })]),
    unknown: z.unknown(),
    omitted: z.undefined().optional(),
  })) {}
  for (const model of [RequestBody, ResponseBody, QueryDto, PathDto, Items, Unused, Boundary]) registry.register(model);

  @Controller('probe')
  class ProbeController {
    @Post()
    @ApiOkResponse({ type: ResponseBody })
    create(@Body() body: RequestBody) { return body; }

    @Get('boundary')
    @ApiOkResponse({ type: Boundary })
    boundary() {}

    @Get(':id')
    @ApiOkResponse({ type: Items })
    list(@Query() query: QueryDto, @Param() path: PathDto) { return { query, path }; }
  }

  let app: INestApplication;
  let raw: OpenAPIObject;
  let document: OpenAPIObject;
  beforeAll(async () => {
    const module = await Test.createTestingModule({ controllers: [ProbeController] }).compile();
    app = module.createNestApplication();
    raw = SwaggerModule.createDocument(app, new DocumentBuilder().setOpenAPIVersion('3.1.0').build());
    document = registry.compose(raw);
  });
  afterAll(async () => { await app?.close(); });

  it('discovers reflected body, structured query/path and explicit responses using final constructors', () => {
    const operation = document.paths['/probe'].post!;
    expect(operation.requestBody).toMatchObject({
      content: { 'application/json': { schema: { $ref: '#/components/schemas/RequestBody' } } },
    });
    expect(operation.responses['200']).toMatchObject({
      content: { 'application/json': { schema: { $ref: '#/components/schemas/ResponseBody' } } },
    });
    expect(document.paths['/probe/{id}'].get?.parameters).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'search', in: 'query', required: true, schema: { type: 'string' } }),
      expect.objectContaining({ name: 'id', in: 'path', required: true, schema: { type: 'string' } }),
    ]));
    expect(document.components?.schemas?.Items).toEqual({ type: 'array', items: { type: 'string' } });
  });

  it('restores lossless components, omits unused registrations and does not mutate the discovered document', () => {
    expect(document.components?.schemas?.RequestBody).toEqual(RequestBody.component);
    expect(document.components?.schemas?.ResponseBody).toEqual(ResponseBody.component);
    expect(document.components?.schemas?.Unused).toBeUndefined();
    expect(JSON.stringify(document)).not.toContain('__nsk_zod_');
    expect(JSON.stringify(raw)).toContain('__nsk_zod_');
    expect(registry.compose(raw)).toEqual(document);
    expect(document.components?.schemas?.ResponseBody).toMatchObject({
      properties: { nullable: { type: ['string', 'null'] }, count: { type: 'string' } },
      required: ['title', 'nullable'], additionalProperties: false,
    });
  });

  it('discovers union, unknown and undefined-only properties without inventing native constraints', () => {
    expect(document.components?.schemas?.Boundary).toEqual(Boundary.component);
    expect(document.components?.schemas?.Boundary).toMatchObject({
      properties: {
        choice: { type: ['string', 'number'] },
        mixed: { anyOf: [{ type: 'string' }, { type: 'object', properties: { value: { type: 'number' } } }] },
        unknown: {},
        omitted: { not: {} },
      },
    });
  });

  it('records the lossy flattened-query boundary rather than promising native query schemas', () => {
    const parameters = document.paths['/probe/{id}'].get!.parameters!;
    expect(parameters).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'nullable', schema: expect.objectContaining({ type: 'string', nullable: true }) }),
      expect.objectContaining({
        name: 'nested',
        schema: expect.objectContaining({ type: 'object', properties: { value: { type: 'string', required: true } } }),
      }),
    ]));
    // Component replacement remains native; it cannot repair the inline parameters above.
    expect(QueryDto.component.properties?.nullable).toEqual({ type: ['string', 'null'] });
  });

  it('rejects duplicate final names but permits idempotent registration', () => {
    expect(() => registry.register(RequestBody)).not.toThrow();
    const duplicate = class RequestBody extends sharedBase {};
    expect(() => registry.register(duplicate)).toThrow('Duplicate DTO component');
  });

  it('rejects ownership collisions with ordinary Swagger components', () => {
    const collision = structuredClone(raw);
    collision.components!.schemas!.RequestBody = { type: 'object' };
    expect(() => registry.compose(collision)).toThrow('Component ownership collision');
  });

  it('checks dangling nested component references, including maps with schema-keyword names', () => {
    const missing = structuredClone(raw);
    missing.components!.schemas!.Nested = {
      type: 'object', properties: { examples: { $ref: '#/components/schemas/Missing' } },
    };
    expect(() => registry.compose(missing)).toThrow('Missing component: #/components/schemas/Missing');
  });

  it('does not treat opaque example/default/extension data as document references', () => {
    const example = structuredClone(raw);
    example.components!.schemas!.Opaque = {
      type: 'object',
      example: { $ref: '#/components/schemas/ExampleNotAReference' },
      default: { $ref: '#/components/schemas/DefaultNotAReference' },
      ...{ 'x-contract': { $ref: '#/components/schemas/ExtensionNotAReference' } },
    };
    expect(() => registry.compose(example)).not.toThrow();
  });

  it('rewrites references from ordinary Swagger properties and explicit extra models', async () => {
    class Wrapper {
      @ApiProperty({ type: ResponseBody })
      body!: ResponseBody;
    }
    @ApiExtraModels(Wrapper, ResponseBody)
    @Controller('wrapper')
    class WrapperController {
      @Get()
      @ApiOkResponse({ type: Wrapper })
      get() {}
    }
    const module = await Test.createTestingModule({ controllers: [WrapperController] }).compile();
    const wrapperApp = module.createNestApplication();
    try {
      const raw = SwaggerModule.createDocument(wrapperApp, new DocumentBuilder().build());
      const document = registry.compose(raw);
      expect(document.components?.schemas?.Wrapper).toMatchObject({
        properties: { body: { $ref: '#/components/schemas/ResponseBody' } },
      });
      expect(document.components?.schemas?.ResponseBody).toEqual(ResponseBody.component);
      expect(getSchemaPath(ResponseBody)).toContain('__nsk_zod_');
    } finally {
      await wrapperApp.close();
    }
  });
});
