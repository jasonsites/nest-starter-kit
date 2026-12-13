import chance from 'test/fixtures';
import { expectTypeOf } from 'vitest';

import { createContainerMarshaller, marshalPageData } from './marshaller';

describe('common.marshaller', () => {
  describe('#createContainerMarshaller', () => {
    it('marshals items and collections without context or metadata', () => {
      const { marshalItem, marshalCollection } = createContainerMarshaller({
        marshalModel: (value: number) => ({ value }),
      });

      const item = marshalItem({ entityModel: 1 });
      const collection = marshalCollection({ entityModels: [2, 3] });
      expect(item).toStrictEqual({ data: { value: 1 } });
      expect(collection).toStrictEqual({ data: [{ value: 2 }, { value: 3 }] });
      expectTypeOf(item).toEqualTypeOf<{ data: { value: number } }>();
      expectTypeOf(collection).toEqualTypeOf<{ data: { value: number }[] }>();
    });

    it('forwards a primitive model context and omits undefined item metadata', () => {
      const marshalModel = vi.fn((value: number, mode?: 'detail' | 'list') => ({ value, mode }));
      const marshalMeta = vi.fn(() => undefined);
      const { marshalItem } = createContainerMarshaller({ marshalModel });
      const result = marshalItem({
        entityModel: 1,
        modelContext: 'detail',
        containerContext: { source: 'cache' },
        query: { expand: [] },
        marshalMeta,
      });

      expect(result).toStrictEqual({ data: { value: 1, mode: 'detail' } });
      expect(marshalModel).toHaveBeenCalledWith(1, 'detail');
      expect(marshalMeta).toHaveBeenCalledWith({ containerContext: { source: 'cache' }, query: { expand: [] } });
    });

    it('supports item metadata without container context', () => {
      const { marshalItem } = createContainerMarshaller({ marshalModel: (value: number) => value });
      const result = marshalItem({
        entityModel: 1,
        query: { expand: ['author'] },
        marshalMeta: ({ query }) => ({ expand: query.expand }),
      });

      expect(result).toStrictEqual({ data: 1, meta: { expand: ['author'] } });
      expectTypeOf(result).toEqualTypeOf<{ data: number; meta?: { expand: string[] } }>();
    });

    it('shares model context across rows and sends only query and container context to marshalMeta', () => {
      const modelContext = new Map([[1, 'one'], [2, 'two']]);
      const marshalModel = vi.fn((id: number, labels?: Map<number, string>) => labels?.get(id));
      const { marshalCollection } = createContainerMarshaller({ marshalModel });
      const containerContext = { total: 42 };
      const query = { limit: 2 };
      const marshalMeta = vi.fn(() => ({ total: 42, limit: 2 }));

      const result = marshalCollection({ entityModels: [2, 1], modelContext, containerContext, query, marshalMeta });

      expect(result).toStrictEqual({ data: ['two', 'one'], meta: { total: 42, limit: 2 } });
      expectTypeOf(result.meta).toEqualTypeOf<{ total: number; limit: number }>();
      expect(marshalModel.mock.calls).toStrictEqual([[2, modelContext], [1, modelContext]]);
      for (const [, context] of marshalModel.mock.calls) expect(context).toBe(modelContext);
      expect(marshalMeta.mock.calls).toStrictEqual([[{ containerContext, query }]]);
    });

    it('constructs metadata even for an empty collection', () => {
      const marshalModel = vi.fn((value: number) => value);
      const { marshalCollection } = createContainerMarshaller({ marshalModel });
      const result = marshalCollection({
        entityModels: [],
        containerContext: { total: 5 },
        query: { offset: 5 },
        marshalMeta: ({ containerContext, query }) => ({ total: containerContext.total, offset: query.offset }),
      });

      expect(result).toStrictEqual({ data: [], meta: { total: 5, offset: 5 } });
      expect(marshalModel).not.toHaveBeenCalled();
    });

    it('rejects partial metadata inputs and mismatched model contexts at compile time', () => {
      const { marshalItem, marshalCollection } = createContainerMarshaller({
        marshalModel: (value: number, offset?: number) => value + (offset ?? 0),
      });

      expectTypeOf(marshalItem).not.toExtend<(input: { entityModel: number; query: object }) => unknown>();
      expectTypeOf(marshalItem).not.toExtend<(input: { entityModel: number; modelContext: string }) => unknown>();
      expectTypeOf(marshalCollection).not.toExtend<(input: {
        entityModels: number[];
        query: object;
        marshalMeta: () => object;
      }) => unknown>();
    });

    it('propagates resource marshalling failures', () => {
      const failure = new Error('resource failure');
      const { marshalItem, marshalCollection } = createContainerMarshaller({
        marshalModel: () => { throw failure; },
      });
      expect(() => marshalItem({ entityModel: 1 })).toThrow(failure);
      expect(() => marshalCollection({ entityModels: [1] })).toThrow(failure);
    });

    it('propagates metadata marshalling failures', () => {
      const { marshalItem, marshalCollection } = createContainerMarshaller({ marshalModel: (value: number) => value });
      const failure = new Error('metadata failure');
      const marshalMeta = () => { throw failure; };
      expect(() => marshalItem({ entityModel: 1, query: {}, marshalMeta })).toThrow(failure);
      expect(() => marshalCollection({ entityModels: [], query: {}, containerContext: {}, marshalMeta }))
        .toThrow(failure);
    });
  });

  describe('#marshalPageData', () => {
    it('converts PostgreSQL count strings without truncation', () => {
      expect(marshalPageData({ limit: 20, offset: 0, total: '42' })).toEqual({ limit: 20, offset: 0, total: 42 });
      expect(marshalPageData({ limit: 20, offset: 0, total: '0' }).total).toBe(0);
    });

    it.each(['', 'no', '1.2', '12garbage', '-1', '9007199254740992'])('rejects invalid counts %j', (total) => {
      expect(() => marshalPageData({ limit: 20, offset: 0, total })).toThrow();
    });
    it('should marshal page data', () => {
      const limit = chance.integer({ min: 1, max: 100 });
      const offset = chance.integer({ min: 0, max: 100 });
      const total = chance.integer({ min: 0, max: 9999 });
      const actual = marshalPageData({ limit, offset, total });
      expect(actual).toHaveProperty('limit', limit);
      expect(actual).toHaveProperty('offset', offset);
      expect(actual).toHaveProperty('total', total);
    });
  });
});
