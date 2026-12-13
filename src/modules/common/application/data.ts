export function datatype(input: any): string {
  // @ts-expect-error - yawn
  return Object.prototype.toString.call(input).match(/.* (.*)\]/)[1].toLowerCase();
}

export function flatten(arr: any[]): any[] {
  return arr.reduce((memo, curr) => memo.concat(Array.isArray(curr)
    ? flatten(curr)
    : curr), []);
}

export function idMismatchMessage(pathId: string, resourceId: string): string {
  return `Resource ID '${resourceId}' and URL path ID '${pathId}' must match`;
}

export function notFoundMessage(id: string): string {
  return `Unable to find resource with ID '${id}'`;
}
