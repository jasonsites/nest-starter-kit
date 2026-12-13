import { NormalizedQueryExpandPartial } from '../models';

export type Expander = {
  [key: string]: { expand: boolean; related: string[]; };
}

/**
 * Create an expander object from a normalized query.
 * @param params.query      - normalized request query (e.g. for position, { expand: ['group', 'profile.user'] })
 * @param params.resources  - direct children resources that may be expanded (e.g. for position, ['group', 'profile'])
 */
export function createExpander(params: {
  query: NormalizedQueryExpandPartial;
  resources: string[];
}): Expander {
  const { query, resources } = params;

  const base = resources.reduce((memo, resource) => {
    memo[resource] = { expand: false, related: [] };
    return memo;
  }, {} as Expander);

  const expander = query.expand.reduce((memo, expansion) => {
    const { resource, subpath } = splitExpansion(expansion);
    memo[resource].expand = true;
    if (subpath) memo[resource].related.push(subpath);
    return memo;
  }, base);

  return expander;
}

export function splitExpansion(str: string): { resource: string; subpath?: string } {
  const dotIndex = str.indexOf('.');
  const noDelimiter = dotIndex === -1;

  const resource = noDelimiter ? str : str.slice(0, dotIndex);
  const subpath = noDelimiter ? undefined : str.slice(dotIndex + 1);

  return { resource, subpath };
}
