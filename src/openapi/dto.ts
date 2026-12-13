import { randomUUID } from 'node:crypto';

import { ApiProperty, ApiPropertyOptions, ApiSchema, OpenAPIObject, getSchemaPath } from '@nestjs/swagger';
import type { SchemaObject } from 'openapi3-ts/oas31';
import type { z } from 'zod';

import { generateSchema } from './schema';

export type ZodDto<T extends z.ZodType = z.ZodType> = {
  new(): z.output<T>;
  readonly schema: T;
  readonly component: SchemaObject;
};

/** Metadata only: request parsing and response marshalling remain explicit. */
export function createZodDto<T extends z.ZodType>(schema: T): ZodDto<T> {
  const component = generateSchema(schema);
  class ZodDtoBase {
    static readonly schema = schema;
    static readonly component = component;
  }
  for (const [name, property] of Object.entries(component.properties ?? {})) {
    ApiProperty(discoveryProperty(property, component.required?.includes(name) ?? false))(ZodDtoBase.prototype, name);
  }
  return ZodDtoBase as ZodDto<T>;
}

/** Public Swagger metadata transports discovery, not a lossless 3.1 contract. */
function discoveryProperty(schema: unknown, required?: boolean): ApiPropertyOptions {
  const property = structuredClone(schema) as Record<string, any>;
  if ('$ref' in property) return { ...property, type: 'object', required } as ApiPropertyOptions;
  for (const keyword of ['allOf', 'anyOf', 'oneOf', 'prefixItems']) {
    if (Array.isArray(property[keyword])) {
      property[keyword] = property[keyword].map((item: unknown) => discoveryProperty(item));
    }
  }
  for (const keyword of ['items', 'not', 'additionalProperties']) {
    if (property[keyword] && typeof property[keyword] === 'object') {
      property[keyword] = discoveryProperty(property[keyword]);
    }
  }
  for (const [name, child] of Object.entries(property.properties ?? {})) {
    property.properties[name] = discoveryProperty(child, property.required?.includes(name) ?? false);
  }
  if (required !== undefined) property.required = required;
  if (Array.isArray(property.type)) {
    property.nullable = property.type.includes('null') || undefined;
    property.type = property.type.find((type: string) => type !== 'null') ?? 'string';
  } else if (property.type === 'null') {
    property.type = 'string';
    property.nullable = true;
  }
  // Generated properties have no reflected design:type. Unknown/union/impossible
  // schemas still need a transport type so Swagger discovery can finish.
  property.type ??= 'object';
  if (property.type === 'array') property.isArray = true;
  return property as ApiPropertyOptions;
}

/** Register final named constructors, never their shared factory bases. */
export function createZodDtoRegistry() {
  const namespace = `__nsk_zod_${randomUUID()}_`;
  const models = new Map<string, { model: ZodDto; discoveryPath: string }>();

  function register<T extends ZodDto>(model: T): void {
    const name = model.name;
    const existing = models.get(name);
    if (existing?.model === model) return;
    if (existing) throw new Error(`Duplicate DTO component: #/components/schemas/${name}`);
    ApiSchema({ name: `${namespace}${name}` })(model);
    models.set(name, { model, discoveryPath: getSchemaPath(model) });
  }

  function compose(document: OpenAPIObject): OpenAPIObject {
    const result = structuredClone(document);
    const schemas = result.components?.schemas ?? {};
    const references = new Map<string, string>();
    for (const name of models.keys()) {
      if (Object.hasOwn(schemas, name)) throw new Error(`Component ownership collision: #/components/schemas/${name}`);
    }
    for (const [name, { model, discoveryPath }] of models) {
      const discoveryName = discoveryPath.slice('#/components/schemas/'.length);
      references.set(discoveryPath, `#/components/schemas/${name}`);
      if (!Object.hasOwn(schemas, discoveryName)) continue;
      // Swagger's public schema types are 3.0-shaped; native components are 3.1.
      schemas[name] = structuredClone(model.component) as typeof schemas[string];
      delete schemas[discoveryName];
    }

    function checkReferences(node: unknown, map = false): void {
      if (Array.isArray(node)) return node.forEach((item) => checkReferences(item));
      if (!node || typeof node !== 'object') return;
      if (map) return Object.values(node).forEach((item) => checkReferences(item));
      for (const [key, value] of Object.entries(node)) {
        if (key === '$ref' && typeof value === 'string' && value.startsWith('#/components/schemas/')) {
          const reference = references.get(value) ?? value;
          (node as Record<string, unknown>)[key] = reference;
          const name = reference.slice('#/components/schemas/'.length);
          if (!Object.hasOwn(schemas, name)) throw new Error(`Missing component: ${reference}`);
        } else if (!['example', 'examples', 'default', 'enum', 'const'].includes(key) && !key.startsWith('x-')) {
          const namedMaps = [
            'schemas', 'properties', 'patternProperties', '$defs', 'responses', 'parameters',
            'headers', 'requestBodies', 'callbacks', 'content', 'links', 'pathItems', 'encoding',
          ];
          checkReferences(value, namedMaps.includes(key));
        }
      }
    }
    checkReferences(result);
    return result;
  }
  return { register, compose };
}
