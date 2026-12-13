import { randomBytes } from 'node:crypto';
import path from 'node:path';

import { defineConfig } from 'vitest/config';

import { decoratorMetadata } from './test/vitest/decorator-metadata.mts';

const root = import.meta.dirname;

export default defineConfig({
  oxc: false,
  plugins: [decoratorMetadata(root)],
  resolve: {
    alias: [
      { find: /^src\//, replacement: `${path.join(root, 'src')}/` },
      { find: /^test\//, replacement: `${path.join(root, 'test')}/` },
    ],
  },
  test: {
    env: { SESSION_SECRET: randomBytes(32).toString('hex'), LOGGER_LEVEL: 'error' },
    environment: 'node',
    globals: true,
    include: ['src/**/*.spec.ts', 'test/**/*.spec.ts'],
    // One mutable database: never run spec files in parallel. Separate runs need separate infrastructure.
    fileParallelism: false,
    maxWorkers: 1,
    pool: 'forks',
    hookTimeout: 30000,
    testTimeout: 30000,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['**/*.spec.ts'],
      reporter: ['text', 'lcov', 'clover'],
      reportsDirectory: './test/coverage',
    },
  },
});
