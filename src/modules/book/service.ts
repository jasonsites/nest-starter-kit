import { Injectable } from '@nestjs/common';

import {
  BookDTORequestCreate,
  BookDTORequestPatch,
  BookModelCollectionContainer,
  BookModelItemContainer,
  BookQueryCollectionNormalized,
} from './interfaces';
import { BookRepository } from './repository';

@Injectable()
export class BookService {
  constructor(private readonly repository: BookRepository) {}

  async create(
    dto: BookDTORequestCreate,
  ): Promise<BookModelItemContainer> {
    return this.repository.create(dto);
  }

  async delete(
    id: string,
  ): Promise<void> {
    await this.repository.delete(id);
    return undefined;
  }

  async detail(
    id: string,
  ): Promise<BookModelItemContainer> {
    return this.repository.detail(id);
  }

  async list(
    query: BookQueryCollectionNormalized,
  ): Promise<BookModelCollectionContainer> {
    return this.repository.list(query);
  }

  async update(
    dto: BookDTORequestPatch,
    id: string,
  ): Promise<BookModelItemContainer> {
    return this.repository.update(dto, id);
  }
}
