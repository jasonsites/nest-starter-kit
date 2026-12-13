import { ContextService } from 'src/packages/context';
import { Injectable } from '@nestjs/common';
import { type Insertable, Updateable, sql } from 'kysely';
import { BookEntity } from 'src/database';
import { uuidv7 } from 'uuidv7';

import { BookResourceCreate, BookResourcePatch } from '../interfaces';

@Injectable()
export class BookCompiler {
  constructor(private readonly context: ContextService) { }

  async compileInsert(params: { resource: BookResourceCreate }): Promise<Insertable<BookEntity>> {
    const { attributes } = params.resource;

    const ctx = this.context;
    const audit = ctx.getAuditContext();

    return {
      id: uuidv7(),
      tenant_id: ctx.getTenantId(),

      title: attributes.title,

      created_context: { user_id: audit.user_id },
      modified_context: { ...audit },
    };
  }

  async compileUpdate(params: { resource: BookResourceCreate | BookResourcePatch }): Promise<Updateable<BookEntity>> {
    const { resource } = params;
    const { attributes } = resource;

    const ctx = this.context;

    return {
      title: attributes.title,

      modified_context: { ...ctx.getAuditContext() },
      modified_on: sql`now()` as unknown as string,
    };
  }
}
