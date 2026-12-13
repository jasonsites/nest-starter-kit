import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequestValidator } from 'src/http/pipes/validator.request';
import { ApiQueryDto } from 'src/openapi/query';

import {
  BookDtoQueryCollection,
  BookDtoRequestCreate,
  BookDtoRequestPatch,
  BookDtoResponseCollection,
  BookDtoResponseItem,
  type BookQueryCollectionNormalized,
  collectionQuerySchema,
  marshalCollectionResponse,
  marshalItemResponse,
  requestDtoCreateSchema,
  requestDtoPatchSchema,
} from './interfaces';
import { BookService } from './service';

@ApiTags('books')
@Controller('books')
export class BookController {
  constructor(private readonly service: BookService) { }

  @Post()
  @ApiOperation({ summary: 'Create Book' })
  @ApiCreatedResponse({ description: 'Book Create', type: BookDtoResponseItem })
  async create(
    @Body(new RequestValidator(requestDtoCreateSchema)) dto: BookDtoRequestCreate,
  ): Promise<BookDtoResponseItem> {
    const container = await this.service.create(dto);
    return marshalItemResponse(container);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete Book' })
  @ApiNoContentResponse({ description: 'Book Delete' })
  async delete(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.service.delete(id);
    return undefined;
  }

  @Get()
  @ApiOperation({
    summary: 'Retrieve Book list',
    description: 'Repeat membership keys: filter[title][in]=Dune&filter[title][in]=Foundation. '
      + 'Filter by character count with filter[title_length][gte]=4. '
      + 'Use each sort field once, in priority order: sort[0][created_on]=asc&sort[1][modified_on]=desc.',
  })
  @ApiQueryDto(BookDtoQueryCollection)
  @ApiOkResponse({ description: 'Book List', type: BookDtoResponseCollection })
  async list(
    @Query(new RequestValidator(collectionQuerySchema)) query: BookQueryCollectionNormalized,
  ): Promise<BookDtoResponseCollection> {
    const container = await this.service.list(query);
    return marshalCollectionResponse(container);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Retrieve Book detail' })
  @ApiOkResponse({ description: 'Book Detail', type: BookDtoResponseItem })
  async detail(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<BookDtoResponseItem> {
    const container = await this.service.detail(id);
    return marshalItemResponse(container);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update Book' })
  @ApiOkResponse({ description: 'Book Update', type: BookDtoResponseItem })
  async update(
    @Body(new RequestValidator(requestDtoPatchSchema)) dto: BookDtoRequestPatch,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<BookDtoResponseItem> {
    const container = await this.service.update(dto, id);
    return marshalItemResponse(container);
  }
}
