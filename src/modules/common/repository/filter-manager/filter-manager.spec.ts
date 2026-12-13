import { ContextService } from 'src/packages/context';
import { Kysely, PostgresDialect, sql } from 'kysely';
import { Pool } from 'pg';
import { ContextDataFX } from 'test/fixtures';
import * as mock from 'test/mocks';

import { FilterManager } from './filter-manager';
import { FilterDefinition, FilterMap, FilterSet } from './interfaces';

type DB = { sample: { id: number; value: number | null }; related: { sample_id: number } };

describe('filter manager SQL', () => {
  const client = new Kysely<DB>({ dialect: new PostgresDialect({ pool: new Pool() }) });
  const context = new mock.ContextService(new ContextDataFX().build());
  // Resolve the real constructor type through Nest in integration tests; this
  // local double only supplies the context contract used by configurations.
  const ctx = context as unknown as ContextService;
  const config: FilterMap<'value'> = { value: { field: 'sample.value' } };
  const compile = (filters: FilterSet<'value'>) => new FilterManager<DB, 'sample', 'value'>(ctx, config, filters)
    .applyFilters(client.selectFrom('sample').selectAll()).compile();

  afterAll(async () => { await client.destroy(); });

  it.each([['eq', 'is null'], ['neq', 'is not null'], ['nexists', 'is null']] as const)(
    'compiles %s null as %s, never a bound equality',
    (op, condition) => {
      const query = compile({ value: { [op]: null } });
      expect(query.sql).toContain(`"sample"."value" ${condition}`);
      expect(query.parameters).toEqual([]);
    },
  );

  it.each([
    ['eq', '=', 3], ['neq', '!=', 3], ['gt', '>', 3], ['gte', '>=', 3],
    ['lt', '<', 3], ['lte', '<=', 3], ['ilike', 'ilike', '%3%'], ['nilike', 'not ilike', '%3%'],
  ])('retains ordinary %s comparisons', (op, sqlOp, parameter) => {
    const query = compile({ value: { [op]: 3 } });
    expect(query.sql).toContain(`"sample"."value" ${sqlOp} $1`);
    expect(query.parameters).toEqual([parameter]);
  });

  it.each([
    ['in', [3], '= $1'], ['nin', [3], '!= $1'],
    ['in', [3, 4], 'in ($1, $2)'], ['nin', [3, 4], 'not in ($1, $2)'],
  ])('retains %s membership (%j)', (op, values, condition) => {
    const query = compile({ value: { [op]: values } });
    expect(query.sql).toContain(`"sample"."value" ${condition}`);
    expect(query.parameters).toEqual(values);
  });

  it('ignores undefined optional entries/operators, not null or zero', () => {
    expect(compile({ value: undefined }).sql).not.toContain('where');
    expect(compile({ value: { eq: undefined } }).sql).not.toContain('where');
    expect(compile({ value: { eq: 0 } }).parameters).toEqual([0]);
    expect(compile({ value: { nexists: true } }).sql).toContain('is null');
  });

  it('applies configurations before predicates and deduplicates joins per query', () => {
    const observed = vi.fn();
    const predicate: NonNullable<FilterDefinition['predicate']> = (query, op, value) => {
      observed(op, value);
      return query.where(sql.ref('sample.value'), op === 'eq' ? '=' : '!=', value);
    };
    const configuration = vi.fn(() => ({
      joins: [{ key: 'sample:related', builder: (query: any) => query.leftJoin('related', 'related.sample_id', 'sample.id') }],
    }));
    const manager = new FilterManager<DB, 'sample', 'value'>(ctx, { value: { predicate, configuration } },
      { value: { eq: 1, neq: 2 } });
    for (let i = 0; i < 2; i++) {
      const query = manager.applyFilters(client.selectFrom('sample').selectAll()).compile();
      expect(query.sql.match(/left join/g)).toHaveLength(1);
      expect(query.parameters).toEqual([1, 2]);
    }
    expect(observed).toHaveBeenCalledTimes(4);
    expect(configuration).toHaveBeenCalledWith({ ctx, op: 'eq', value: 1 });
  });

  it('rejects unsupported field operators', () => {
    expect(() => compile({ value: { bad: 1 } } as FilterSet<'value'>)).toThrow('Unsupported operator');
  });
});
