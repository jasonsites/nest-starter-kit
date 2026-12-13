export function datatype(input: any): string {
  // @ts-expect-error - yawn
  return Object.prototype.toString.call(input).match(/.* (.*)\]/)[1].toLowerCase();
}

export function flatten(arr: any[]): any[] {
  return arr.reduce((memo, curr) => memo.concat(Array.isArray(curr)
    ? flatten(curr)
    : curr), []);
}

export function idMismatchMessage(pathID: string, resourceID: string): string {
  return `Resource ID '${resourceID}' and URL path ID '${pathID}' must match`;
}

export function notFoundMessage(id: string): string {
  return `Unable to find resource with ID '${id}'`;
}
