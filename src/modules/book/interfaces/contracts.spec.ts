import { attribute, model, query } from 'src/modules/common';
import { BookEntityModelFx } from 'test/fixtures';
import { z } from 'zod';

import { collectionQuerySchema, requestDtoCreateSchema, requestDtoPatchSchema } from './request';
import {
  marshalCollectionResponse,
  marshalItemResponse,
  responseDtoCollectionSchema,
  responseDtoItemSchema,
} from './response';
import { BookModelMarshaller } from '../repository/marshallers/model';

describe('native Zod 4 contracts', () => {
  it('normalizes omitted and partial page inputs without mutating the request', () => {
    expect(collectionQuerySchema.parse({})).toEqual({
      filter: {}, page: { limit: 20, offset: 0 }, sort: [{ modified_on: 'desc' }],
    });
    const input = { page: { limit: '5' } };
    expect(collectionQuerySchema.parse(input).page).toEqual({ limit: 5, offset: 0 });
    expect(input).toEqual({ page: { limit: '5' } });
    expect(collectionQuerySchema.parse({ filter: {}, sort: [] }).sort).toEqual([]);
  });

  it.each([
    { page: null }, { page: { limit: null } }, { page: { limit: 'no' } },
    { page: { limit: Infinity } }, { page: { offset: -1 } },
    { page: { limit: '1.5' } }, { page: { offset: '0.5' } },
    { filter: { unknown: { eq: 'x' } } }, { unknown: true },
    { sort: [{ modified_on: 'bad' }] },
    { sort: [{ title: 'asc' }] },
    { sort: [{ modified_on: 'asc' }, { modified_on: 'desc' }] },
    { sort: { modified_on: 'asc' } },
    { page: { total: 10 } },
  ])('rejects invalid query input %j', (input) => {
    expect(collectionQuerySchema.safeParse(input).success).toBe(false);
  });

  it('preserves explicit coercion and literal commas in membership values', () => {
    expect(query.page.defaultSchema.parse({ offset: null }).offset).toBe(0);
    expect(collectionQuerySchema.parse({ filter: { title: { in: 'a,b' } } }).filter).toEqual({
      title: { in: ['a,b'] },
    });
  });

  it('preserves ordered sorts and the existing multi-key entry admission', () => {
    const sort = [{ created_on: 'asc' }, { modified_on: 'desc' }];
    expect(collectionQuerySchema.parse({ sort }).sort).toEqual(sort);
    expect(collectionQuerySchema.parse({ sort: [{ created_on: 'asc', modified_on: 'desc' }] }).sort)
      .toEqual([{ created_on: 'asc', modified_on: 'desc' }]);
    const multiKey = collectionQuerySchema.parse({ sort: [{ modified_on: 'asc', created_on: 'desc' }] });
    expect(Object.keys(multiKey.sort[0])).toEqual(['created_on', 'modified_on']);
  });

  it('projects only the HTTP fields from item and collection containers', () => {
    const data = new BookModelMarshaller().marshalModel(new BookEntityModelFx().build());
    const meta = { page: { limit: 20, offset: 0, total: 1 }, sort: [] };
    const item = { data, internal: true };
    const collection = { data: [data], meta, internal: true };

    expect(marshalItemResponse(item)).toStrictEqual({ data });
    expect(marshalCollectionResponse(collection)).toStrictEqual({ data: [data], meta });
    expect(responseDtoItemSchema.safeParse(item).success).toBe(false);
    expect(responseDtoCollectionSchema.safeParse(collection).success).toBe(false);
  });

  it('requires complete, noncoercing response metadata even for an empty collection', () => {
    const meta = { page: { limit: 20, offset: 0, total: 0 }, sort: [] };
    expect(responseDtoCollectionSchema.parse({ data: [], meta })).toEqual({ data: [], meta });
    for (const invalid of [
      { data: [] }, { data: [], meta: {} },
      { data: [], meta: { ...meta, page: { limit: 20, offset: 0 } } },
      { data: [], meta: { ...meta, page: { ...meta.page, total: '0' } } },
      { data: [], meta: { ...meta, page: { ...meta.page, total: -1 } } },
      { data: [], meta: { ...meta, sort: undefined } },
      { data: [], meta: { ...meta, filter: {} } },
      { data: [], meta, solo: false },
    ]) expect(responseDtoCollectionSchema.safeParse(invalid).success).toBe(false);
    expect(responseDtoItemSchema.safeParse({ data: [] }).success).toBe(false);
  });

  it('keeps create attributes required and updates sparse, strict and non-null', () => {
    const id = '00000000-0000-0000-0000-000000000001';
    const data = { type: 'domain_book', id, attributes: {} };
    expect(requestDtoPatchSchema.parse({ data })).toEqual({ data });
    expect(requestDtoCreateSchema.safeParse({ data: { type: 'domain_book', attributes: {} } }).success).toBe(false);
    expect(requestDtoPatchSchema.safeParse({ data: { ...data, attributes: { title: null } } }).success).toBe(false);
    expect(requestDtoPatchSchema.safeParse({ data: { ...data, attributes: { extra: true } } }).success).toBe(false);
    expect(requestDtoPatchSchema.safeParse({ data: { ...data, extra: true } }).success).toBe(false);
  });

  it('deliberately retains GUID acceptance rather than requiring RFC UUID variant/version bits', () => {
    expect(model.idSchema.parse('00000000-0000-0000-0000-000000000001')).toBeDefined();
    expect(attribute.tenantIdSchema.safeParse('not-a-guid').success).toBe(false);
  });

  it('uses finite numbers and leaves audit dates as descriptive strings', () => {
    expect(z.number().safeParse(Infinity).success).toBe(false);
    expect(model.meta.createdOnSchema.parse('descriptive-string')).toBe('descriptive-string');
  });

  it('uses native default short-circuiting versus prefault parsing deliberately', () => {
    const schema = z.string().transform((value) => value.length);
    expect(schema.default(7).parse(undefined)).toBe(7);
    expect(schema.prefault('abc').parse(undefined)).toBe(3);
    expect(z.strictObject({ value: z.string().default('x') }).partial().parse({})).toEqual({ value: 'x' });
  });
});
