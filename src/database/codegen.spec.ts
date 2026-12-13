import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';

describe('configured database code generation', () => {
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'nsk-codegen-'));
    writeFileSync(join(directory, 'kysely-codegen'), `#!/usr/bin/env node
console.log(JSON.stringify({
  args: process.argv.slice(2),
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  host: process.env.PGHOST,
  port: process.env.PGPORT,
  database: process.env.PGDATABASE
}));
`, { mode: 0o755 });
  });

  afterEach(() => rmSync(directory, { recursive: true, force: true }));

  const environment = {
    POSTGRES_DB: 'disposable_test', POSTGRES_HOST: 'postgres.test', POSTGRES_PASSWORD: 'test@:/ password',
    POSTGRES_PORT: '5433', POSTGRES_USER: 'test_user',
  };

  it('passes configured fields separately, including URI-special password characters', () => {
    const result = spawnSync('bash', [resolve('etc/database/codegen.sh')], {
      env: { ...process.env, ...environment, PATH: `${directory}${delimiter}${process.env.PATH}` },
      encoding: 'utf8',
    });
    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({
      args: [
        '--dialect=postgres', '--out-file=src/database/database.ts', '--url=postgres://',
        '--exclude-pattern=+(schema_migrations|kysely_migration|kysely_migration_lock)',
      ],
      user: environment.POSTGRES_USER, password: environment.POSTGRES_PASSWORD, host: environment.POSTGRES_HOST,
      port: environment.POSTGRES_PORT, database: environment.POSTGRES_DB,
    });
  });

  it('fails before invoking codegen if connection configuration is missing', () => {
    const result = spawnSync('bash', [resolve('etc/database/codegen.sh')], {
      env: {
        ...process.env, ...environment, POSTGRES_DB: '', PATH: `${directory}${delimiter}${process.env.PATH}`,
      },
      encoding: 'utf8',
    });
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('POSTGRES_DB is required');
    expect(result.stdout).toBe('');
  });
});
