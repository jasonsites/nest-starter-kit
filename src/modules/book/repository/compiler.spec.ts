import { ContextService } from 'src/packages/context';
import { Test, TestingModule } from '@nestjs/testing';
import { assertCompileInsert, assertCompileUpdate } from 'test/assertions/book/compiler';
import { BookDTORequestCreateFX, BookDTORequestPatchFX, ContextDataFX } from 'test/fixtures';
import * as mock from 'test/mocks';

import { BookCompiler } from './compiler';

describe('book.compiler', () => {
  let tm: TestingModule;
  let compiler: BookCompiler;

  const context = new ContextDataFX().build();
  const ctx = new mock.ContextService(context);

  beforeAll(async () => {
    tm = await Test
      .createTestingModule({ providers: [ContextService, BookCompiler] })
      .overrideProvider(ContextService).useValue(ctx)
      .compile();
    compiler = tm.get(BookCompiler);
  });

  afterAll(async () => {
    await tm.close();
  });

  it('should compile a book db insert model', async () => {
    const dto = new BookDTORequestCreateFX().build();
    const { data: resource } = dto;
    const actual = await compiler.compileInsert({ resource });
    assertCompileInsert({ actual, expected: { context, dto } });
  });

  it('should compile a book db update model', async () => {
    const dto = new BookDTORequestPatchFX().build();
    const { data: resource } = dto;
    const actual = await compiler.compileUpdate({ resource });
    assertCompileUpdate({ actual, expected: { context, dto } });
  });
});
