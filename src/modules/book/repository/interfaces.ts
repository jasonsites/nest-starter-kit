import { Selectable } from 'kysely';
import { BookEntity } from 'src/database';

export type BookEntityModel = {
  record: Selectable<BookEntity>;
};
