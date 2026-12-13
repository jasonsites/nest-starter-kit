import chance from 'test/fixtures';

import { appendSortConditions, interpolateSQL } from './utilities';
import { SortEntry } from '../models';

describe('common repository utilities', () => {
  describe('#appendSortConditions', () => {
    it('should append a query.orderBy clause for each sort entry', () => {
      let count = 0;
      const outer = [...Array(chance.integer({ min: 1, max: 3 })).keys()];
      const sort = outer.map(() => {
        const inner = [...Array(chance.integer({ min: 1, max: 3 })).keys()];
        return inner.reduce(
          (memo) => {
            memo[chance.word()] = chance.pickone(['asc', 'desc']);
            count += 1;
            return memo;
          },
          <SortEntry>{},
        );
      });

      const query = {
        orderBy: vi.fn().mockReturnThis(),
      };
      appendSortConditions(query, sort);
      expect(query.orderBy).toHaveBeenCalledTimes(count);
    });
  });

  describe('#interpolateSQL', () => {
    it('should interpolate a simple SQL statement', () => {
      const id = chance.guid();
      const compiled = {
        sql: 'SELECT * FROM table WHERE id = $1;',
        parameters: [id],
      };
      const actual = interpolateSQL(compiled);
      expect(actual).toBe(`SELECT * FROM table WHERE id = '${id}';`);
    });

    it('should interpolate different data types correctly', () => {
      const str = 'string';
      const num = 9999;
      const bool = true;
      const date = new Date();
      const uuid = chance.guid();
      const compiled = {
        sql: 'one = $1 two = $2 three = $3 four = $4 five = $5',
        parameters: [str, num, bool, date, uuid],
      };
      const actual = interpolateSQL(compiled);
      expect(actual).toBe(`one = '${str}' two = ${num} three = ${bool} four = '${date}' five = '${uuid}';`);
    });

    it('should interpolate a more complex SQL statement', () => {
      const one = chance.guid();
      const two = chance.word();
      const three = chance.guid();
      const four = chance.word();
      const five = chance.guid();
      const compiled = {
        sql: 'SELECT count(*) AS "count" FROM "tableA" AS "a" INNER JOIN "tableB" AS "b" ON "b"."id" = "a"."field3" WHERE "a"."field2" = $1 AND "a"."field4" = $2 AND "b"."field2" = $3 AND "b"."field4" = $4 AND "b"."field1" = $5',
        parameters: [one, two, three, four, five],
      };
      const actual = interpolateSQL(compiled);
      expect(actual).toBe(`SELECT count(*) AS count FROM tableA AS a INNER JOIN tableB AS b ON b.id = a.field3 WHERE a.field2 = '${one}' AND a.field4 = '${two}' AND b.field2 = '${three}' AND b.field4 = '${four}' AND b.field1 = '${five}';`);
    });

    it('should not throw on missing parameters', () => {
      const compiled = {
        sql: 'one = $1 two = $2 three = $3 four = $4',
        parameters: [],
      };
      const actual = interpolateSQL(compiled);
      expect(actual).toBe('one = undefined two = undefined three = undefined four = undefined;');
    });
  });
});
