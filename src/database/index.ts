import { Generated, Kysely, Selectable } from 'kysely';

import * as db from './database';

export { DatabaseSeeder } from './seeder';

export type EntityAuditFields = {
  created_context: db.Generated<db.Json>;
  created_on: db.Generated<db.Timestamp>;
  modified_context: db.Generated<db.Json>;
  modified_on: db.Generated<db.Timestamp>;
};

export type EntityMetaFields = EntityAuditFields & {
  status: Generated<db.RecordStatus>;
}

export type EntityModelWithMetaFields = {
  record: Selectable<EntityMetaFields> & { [key: string]: any };
};

// String literal types
export type { RecordStatus } from './database';

// Add any new kysely-codegen generated interfaces/types here to maintain
// Entity suffix naming convention.

export type BookEntity = db.Book;

export type DB = db.DB;
export class Database extends Kysely<DB> {}
