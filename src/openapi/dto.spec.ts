import { z } from 'zod';

import { createZodDto, createZodDtoRegistry } from './dto';

describe('metadata-only DTO factory', () => {
  it('types DTO instances as parsed outputs while documenting inputs', () => {
    const schema = z.object({ value: z.string().transform((value) => value.length) });
    class Example extends createZodDto(schema) {}
    const input: z.input<typeof schema> = { value: 'abc' };
    const output: Example = Example.schema.parse(input);
    const size: number = output.value;
    expect(size).toBe(3);
    expect(Example.component.properties?.value).toEqual({ type: 'string' });
    expect(output).not.toBeInstanceOf(Example);
    expect(new Example()).toEqual({});
  });

  it('supports array DTOs and does not regenerate schemas on final-constructor registration', () => {
    const transform = vi.fn((value: string) => value.length);
    class Items extends createZodDto(z.array(z.string().transform(transform))) {}
    const parsed: Items = Items.schema.parse(['abc']);
    expect(parsed).toEqual([3]);
    expect(Items.component).toEqual({ type: 'array', items: { type: 'string' } });
    const component = Items.component;
    createZodDtoRegistry().register(Items);
    expect(Items.component).toBe(component);
    expect(transform).toHaveBeenCalledTimes(1);
  });
});
