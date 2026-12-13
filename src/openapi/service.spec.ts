import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { BookController } from 'src/modules/book/controller';
import { BookDtoQueryCollection } from 'src/modules/book/interfaces';
import { BookService } from 'src/modules/book/service';
import { createSchemaBeforeZod4, pathsBeforeZod4 } from 'test/fixtures/book/openapi-before-zod4';

import { requestInterceptor } from './query';
import { OpenApiService } from './service';

describe('Book OpenAPI contract migration', () => {
  let app: INestApplication;
  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [BookController],
      providers: [
        { provide: BookService, useValue: {} },
        {
          provide: ConfigService,
          useValue: { get: () => ({ title: 'Book contract', description: '', version: '1', server: '/', path: '/docs' }) },
        },
      ],
    }).compile();
    app = module.createNestApplication();
  });
  afterAll(async () => { await app?.close(); });

  it('preserves historical operations and status codes with the renamed Book components', () => {
    const service = new OpenApiService(app).buildDocument();
    const document = service.getDocument();
    expect(document.openapi).toBe('3.1.0');
    // Keep the original fixture intact. Only the query documentation and these references changed.
    const paths = structuredClone(document.paths);
    paths['/books'].get!.parameters = [];
    delete paths['/books'].get!.description;
    const expected = structuredClone(pathsBeforeZod4);
    const books = expected['/books'];
    const book = expected['/books/{id}'];
    const item = '#/components/schemas/BookDtoResponseItem';
    books.post.responses['201'].content['application/json'].schema.$ref = item;
    book.get.responses['200'].content['application/json'].schema.$ref = item;
    book.patch.responses['200'].content['application/json'].schema.$ref = item;
    book.patch.requestBody.content['application/json'].schema.$ref = '#/components/schemas/BookDtoRequestPatch';
    books.get.responses['200'].content['application/json'].schema.$ref = '#/components/schemas/BookDtoResponseCollection';
    expect(paths).toEqual(expected);
    expect(Object.keys(document.components?.schemas ?? {}).sort()).toEqual([
      'BookDtoQueryCollection',
      'BookDtoRequestCreate',
      'BookDtoRequestPatch',
      'BookDtoResponseCollection',
      'BookDtoResponseItem',
    ]);
    expect(service.buildDocument().getDocument()).toEqual(document);
  });

  it('changes only literal/example representation in the retained create contract', () => {
    function nativeMetadata(value: any): any {
      if (Array.isArray(value)) return value.map(nativeMetadata);
      if (!value || typeof value !== 'object') return value;
      return Object.fromEntries(Object.entries(value).map(([key, child]) => {
        if (key === 'example') return ['examples', [child]];
        if (key === 'enum' && Array.isArray(child) && child.length === 1) return ['const', child[0]];
        return [key, nativeMetadata(child)];
      }));
    }
    const document = new OpenApiService(app).buildDocument().getDocument();
    expect(document.components?.schemas?.BookDtoRequestCreate).toEqual(nativeMetadata(createSchemaBeforeZod4));
  });

  it('keeps update omission and native input-transform documentation explicit', () => {
    const schemas = new OpenApiService(app).buildDocument().getDocument().components!.schemas as Record<string, any>;
    const attributes = schemas.BookDtoRequestPatch.properties.data.properties.attributes;
    expect(attributes.required).toBeUndefined();
    expect(attributes.additionalProperties).toBe(false);
    expect(schemas.BookDtoQueryCollection.properties.filter.default).toEqual({});
    expect(schemas.BookDtoQueryCollection.properties.filter.properties.title.properties.in.anyOf).toMatchObject([
      { type: 'array', minItems: 1, items: { type: 'string' } }, { type: 'string' },
    ]);
    const { meta } = schemas.BookDtoResponseCollection.properties;
    expect(meta.required.sort()).toEqual(['page', 'sort']);
    expect(meta.properties.filter).toBeUndefined();
    expect(meta.properties.page.required.sort()).toEqual(['limit', 'offset', 'total']);
    expect(meta.properties.page.properties.total).toMatchObject({ type: 'integer', minimum: 0 });
    expect(meta.properties.page.properties.limit.default).toBeUndefined();
    expect(meta.properties.sort.default).toBeUndefined();
    expect(schemas.BookDtoResponseItem.properties.data.type).toBe('object');
    expect(schemas.BookDtoResponseCollection.properties.data.type).toBe('array');
  });

  it('preserves native schemas and serialization on structured query parameters', () => {
    const document = new OpenApiService(app).buildDocument().getDocument();
    const operation = document.paths['/books'].get!;
    expect(operation.parameters).toHaveLength(3);
    for (const name of ['filter', 'page', 'sort']) {
      expect(operation.parameters).toContainEqual({
        name, in: 'query', required: false, style: 'deepObject', explode: true,
        schema: BookDtoQueryCollection.component.properties![name],
      });
    }
    expect(operation.description).toContain('filter[title][in]=Dune&filter[title][in]=Foundation');
  });

  it('leaves scalar text, malformed JSON and already bracketed filter values untouched', () => {
    for (const url of ['/books', '/books?search=null', '/books?filter[title]={bad', '/books?filter[title][eq]={"x":1}']) {
      expect(requestInterceptor({ url }).url).toBe(url);
    }
  });
});
