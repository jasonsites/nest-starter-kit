import { InternalServerErrorException } from '@nestjs/common';
import { EntityModelWithMetaFields } from 'src/database';
import { JsonObject } from 'src/database/database';

import { MetaBase, MetaStatus, PageQueryWithTotal } from '../models';

export type ContainerMetaMarshallerInput<Query, ContainerContext> = {
  containerContext: ContainerContext;
  query: Query;
};

type ItemParams<EntityModel, ModelContext> = {
  entityModel: EntityModel;
  modelContext?: ModelContext;
};

type CollectionParams<EntityModel, ModelContext> = {
  entityModels: EntityModel[];
  modelContext?: ModelContext;
};

type WithoutMeta = {
  containerContext?: never;
  marshalMeta?: never;
  query?: never;
};

type ItemMetaParams<Meta, ContainerContext, Query> = {
  containerContext?: ContainerContext;
  marshalMeta: (input: ContainerMetaMarshallerInput<Query, ContainerContext | undefined>) => Meta | undefined;
  query: Query;
};

type CollectionMetaParams<Meta, ContainerContext, Query> = {
  containerContext: ContainerContext;
  marshalMeta: (input: ContainerMetaMarshallerInput<Query, ContainerContext>) => Meta;
  query: Query;
};

/** Resolve model context once per call. Only the metadata callback receives the query and container context. */
export function createContainerMarshaller<EntityModel, DomainModel, ModelContext = undefined>(params: {
  marshalModel: (entityModel: EntityModel, modelContext?: ModelContext) => DomainModel;
}) {
  const { marshalModel } = params;

  function marshalItem(
    params: ItemParams<EntityModel, ModelContext> & WithoutMeta,
  ): { data: DomainModel };
  function marshalItem<Meta, ContainerContext, Query>(
    params: ItemParams<EntityModel, ModelContext> & ItemMetaParams<Meta, ContainerContext, Query>,
  ): { data: DomainModel; meta?: Meta };
  function marshalItem<Meta, ContainerContext, Query>(
    params: ItemParams<EntityModel, ModelContext> & (WithoutMeta | ItemMetaParams<Meta, ContainerContext, Query>),
  ): { data: DomainModel; meta?: Meta } {
    const { entityModel, modelContext } = params;
    const data = marshalModel(entityModel, modelContext);
    if (!params.marshalMeta) return { data };

    const { containerContext, marshalMeta, query } = params;
    const meta = marshalMeta({ containerContext, query });
    return meta === undefined ? { data } : { data, meta };
  }

  function marshalCollection(
    params: CollectionParams<EntityModel, ModelContext> & WithoutMeta,
  ): { data: DomainModel[] };
  function marshalCollection<Meta, ContainerContext, Query>(
    params: CollectionParams<EntityModel, ModelContext> & CollectionMetaParams<Meta, ContainerContext, Query>,
  ): { data: DomainModel[]; meta: Meta };
  function marshalCollection<Meta, ContainerContext, Query>(
    params: CollectionParams<EntityModel, ModelContext> & (
      WithoutMeta | CollectionMetaParams<Meta, ContainerContext, Query>
    ),
  ): { data: DomainModel[]; meta?: Meta } {
    const { entityModels, modelContext } = params;
    const data = entityModels.map((entityModel) => marshalModel(entityModel, modelContext));
    if (!params.marshalMeta) return { data };

    const { containerContext, marshalMeta, query } = params;
    return { data, meta: marshalMeta({ containerContext, query }) };
  }

  return { marshalItem, marshalCollection };
}

export function marshalModelMeta(model: EntityModelWithMetaFields): MetaBase {
  const { created_on, modified_on } = model.record;
  const created_context = model.record.created_context as JsonObject;
  const modified_context = model.record.modified_context as JsonObject;

  return {
    status: model.record.status as MetaStatus,
    created_on: created_on.toISOString(),
    created_context: {
      impersonator_id: created_context.impersonator_id as string,
      user_id: created_context.user_id as string,
    },
    modified_on: modified_on.toISOString(),
    modified_context: {
      impersonator_id: modified_context.impersonator_id as string,
      trace_id: modified_context.trace_id as string,
      user_id: modified_context.user_id as string,
    },
  };
}

export function marshalPageData(
  params: Omit<PageQueryWithTotal, 'total'> & { total: string | number },
): PageQueryWithTotal {
  const { limit, offset, total } = params;
  return { limit, offset, total: normalizePageTotal(total) };
}

export function normalizePageTotal(total: string | number): number {
  const count = Number(total);
  if (String(total).trim() === '' || !Number.isSafeInteger(count) || count < 0) {
    throw new InternalServerErrorException(undefined, { cause: 'Invalid pagination total' });
  }
  return count;
}
