import { ContextService } from 'src/packages/context';
import { BadRequestException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Database } from 'src/database';
import { idMismatchMessage, notFoundMessage } from 'src/modules/common';
import { PostgresClientProvider } from 'src/packages/kysely';

import { BookCompiler } from './compiler';
import {
  BookDtoRequestCreate,
  BookDtoRequestPatch,
  BookModelCollectionContainer,
  BookModelItemContainer,
  BookQueryCollectionNormalized,
} from '../interfaces';
import { BookContainerMarshaller } from './marshallers/container';
import { BookSelector } from './selector/selector';

@Injectable()
export class BookRepository {
  private readonly logger = new Logger();

  constructor(
    private readonly context: ContextService,
    private readonly compiler: BookCompiler,
    private readonly marshaller: BookContainerMarshaller,
    private readonly selector: BookSelector,
    @Inject(PostgresClientProvider) private readonly client: Database,
  ) { }

  async create(dto: BookDtoRequestCreate): Promise<BookModelItemContainer> {
    const { data: resource } = dto;

    const insert = await this.compiler.compileInsert({ resource });

    const record = await this.client
      .insertInto('book')
      .values(insert)
      .returningAll()
      .executeTakeFirstOrThrow();

    return this.marshaller.marshalItem({ entityModel: { record } });
  }

  async delete(id: string): Promise<void> {
    const tenantId = this.context.getTenantId();

    const [{ numDeletedRows: count }] = await this.client
      .deleteFrom('book')
      .where('id', '=', id)
      .where('tenant_id', '=', tenantId)
      .where('status', '=', 'active')
      .execute();

    if (count === BigInt(0)) throw new NotFoundException(notFoundMessage(id));
    this.logger.debug(`rows deleted: ${count}`);

    return undefined;
  }

  async detail(id: string): Promise<BookModelItemContainer> {
    const entityModel = await this.selector.selectOne(this.client, { id });
    if (!entityModel) throw new NotFoundException(notFoundMessage(id));

    return this.marshaller.marshalItem({ entityModel });
  }

  async list(query: BookQueryCollectionNormalized): Promise<BookModelCollectionContainer> {
    const { entityModels, total } = await this.selector.selectPage(this.client, { query });

    return this.marshaller.marshalCollection({
      containerContext: { page: { total } },
      entityModels,
      query,
    });
  }

  async update(dto: BookDtoRequestPatch, id: string): Promise<BookModelItemContainer> {
    const { data: resource } = dto;

    if (resource.id !== id) throw new BadRequestException(idMismatchMessage(id, resource.id));

    const tenantId = this.context.getTenantId();
    const update = await this.compiler.compileUpdate({ resource });

    const entityModel = await this.client.transaction().execute(async (trx) => {
      const [record] = await trx
        .updateTable('book')
        .set(update)
        .where('id', '=', id)
        .where('tenant_id', '=', tenantId)
        .where('status', '=', 'active')
        .returningAll()
        .execute();

      if (!record) throw new NotFoundException(notFoundMessage(id));

      return { record };
    });

    return this.marshaller.marshalItem({ entityModel });
  }
}
