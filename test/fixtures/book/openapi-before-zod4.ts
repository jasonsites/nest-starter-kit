// Retained pre-SK-05 projection from the foundation Docker image e61f1f7ed5c3.
// Full before/after documents are retained locally under .artifacts/.
// Do not regenerate this historical contract to hide migration drift.
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const content = (name: string) => ({ 'application/json': { schema: ref(name) } });
const id = [{ name: 'id', required: true, in: 'path', schema: { type: 'string' } }];

export const pathsBeforeZod4 = {
  '/books': {
    post: {
      operationId: 'BookController_create', parameters: [],
      requestBody: { required: true, content: content('BookDTORequestCreate') },
      responses: { '201': { description: 'Book Create', content: content('BookDTOResponseDetail') } },
      summary: 'Create Book', tags: ['books'],
    },
    get: {
      operationId: 'BookController_list', parameters: [],
      responses: { '200': { description: 'Book List', content: content('BookDTOResponseList') } },
      summary: 'Retrieve Book list', tags: ['books'],
    },
  },
  '/books/{id}': {
    delete: {
      operationId: 'BookController_delete', parameters: id,
      responses: { '204': { description: 'Book Delete' } },
      summary: 'Delete Book', tags: ['books'],
    },
    get: {
      operationId: 'BookController_detail', parameters: id,
      responses: { '200': { description: 'Book Detail', content: content('BookDTOResponseDetail') } },
      summary: 'Retrieve Book detail', tags: ['books'],
    },
    patch: {
      operationId: 'BookController_update', parameters: id,
      requestBody: { required: true, content: content('BookDTORequestUpdate') },
      responses: { '200': { description: 'Book Update', content: content('BookDTOResponseDetail') } },
      summary: 'Update Book', tags: ['books'],
    },
  },
};

export const createSchemaBeforeZod4 = {
  type: 'object',
  properties: {
    data: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['domain_book'], description: 'Resource type', example: 'domain_book' },
        attributes: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'Title', example: 'Do Androids Dream of Electric Sheep?' },
          },
          required: ['title'], additionalProperties: false,
        },
      },
      required: ['type', 'attributes'], additionalProperties: false,
    },
  },
  required: ['data'], additionalProperties: false,
};
