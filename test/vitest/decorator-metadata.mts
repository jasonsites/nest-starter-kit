import path from 'node:path';

import ts from 'typescript';

/** Preserve Nest constructor DI metadata and production class-field semantics; this does not typecheck. */
export function decoratorMetadata(root: string) {
  const config = ts.readConfigFile(path.join(root, 'tsconfig.json'), ts.sys.readFile);
  if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
  if (parsed.errors.length) {
    throw new Error(parsed.errors.map((error) => ts.flattenDiagnosticMessageText(error.messageText, '\n')).join('\n'));
  }
  const compilerOptions: ts.CompilerOptions = {
    ...parsed.options,
    declaration: false,
    incremental: false,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    removeComments: false,
    sourceMap: true,
  };
  return {
    name: 'nsk:decorator-metadata',
    enforce: 'pre' as const,
    transform(code: string, id: string) {
      const [fileName] = id.split('?');
      if (!fileName.endsWith('.ts') || fileName.includes('/node_modules/')) return null;
      const { outputText, sourceMapText } = ts.transpileModule(code, { compilerOptions, fileName });
      const map = sourceMapText ? { ...JSON.parse(sourceMapText), sourceRoot: '', sources: [fileName] } : null;
      return { code: outputText, map };
    },
  };
}
