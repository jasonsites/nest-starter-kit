import { applyDecorators } from '@nestjs/common';
import { ApiExtraModels, ApiQuery, type SchemaObject } from '@nestjs/swagger';

import type { ZodDto } from './dto';

/** Nest's DTO expansion loses serialization options and rewrites nested union schemas. */
export function ApiQueryDto(dto: ZodDto): MethodDecorator {
  const { properties = {}, required = [] } = dto.component;
  return applyDecorators(
    ApiExtraModels(dto),
    ...Object.entries(properties).map(([name, schema]) => {
      const structured = 'type' in schema && (schema.type === 'object' || schema.type === 'array');
      return ApiQuery({
        name,
        required: required.includes(name),
        schema: schema as SchemaObject,
        ...(structured && { style: 'deepObject', explode: true }),
      });
    }),
  );
}

// Swagger UI embeds this function as browser JavaScript. Keep it self-contained.
export function requestInterceptor<T extends { url: string }>(request: T): T {
  const start = request.url.indexOf('?');
  if (start < 0) return request;

  const [query, fragment] = request.url.slice(start + 1).split('#', 2);
  const params = new URLSearchParams(query);
  const result = new URLSearchParams();
  let sortIndex = 0;
  let changed = false;

  function append(name: string, value: unknown): void {
    if (Array.isArray(value)) {
      // Membership arrays repeat a key; ordered objects need distinct indices.
      value.forEach((item, index) => append(typeof item === 'object' ? `${name}[${index}]` : name, item));
    } else if (value !== null && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) append(`${name}[${key}]`, child);
    } else {
      result.append(name, String(value));
    }
  }

  for (const [name, value] of params) {
    // Swagger encodes each nested object as JSON, e.g. filter[title]={"in":["a","b"]}.
    if ((/^filter\[[^\]]+\]$/.test(name) || name === 'sort') && value.startsWith('{')) {
      let object: unknown;
      try {
        object = JSON.parse(value);
      } catch {
        result.append(name, value);
        continue;
      }
      append(name === 'sort' ? `sort[${sortIndex++}]` : name, object);
      changed = true;
    } else {
      result.append(name, value);
    }
  }
  if (changed) request.url = request.url.slice(0, start + 1) + result + (fragment ? `#${fragment}` : '');
  return request;
}
