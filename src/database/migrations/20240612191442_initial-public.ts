import { Kysely, sql } from 'kysely';

export async function down(client: Kysely<any>): Promise<void> {
  const raw = sql`
DROP TABLE IF EXISTS book;

DROP TYPE IF EXISTS record_status;
`;

  await raw.execute(client);
}

export async function up(client: Kysely<any>): Promise<void> {
  const raw = sql`
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_type WHERE typname = 'record_status' AND typcategory = 'E') THEN
        CREATE TYPE record_status AS ENUM ('active', 'deleted');
    END IF;
END
$$;

-- Book Entity
CREATE TABLE IF NOT EXISTS book (
    id                            uuid                          PRIMARY KEY,
    tenant_id                     uuid              NOT NULL,
    title                         text              NOT NULL,

    status                        record_status     NOT NULL    DEFAULT 'active',
    created_on                    timestamptz       NOT NULL    DEFAULT (now() at time zone 'utc'),
    created_context               jsonb             NOT NULL    DEFAULT '{}'::jsonb,
    modified_on                   timestamptz       NOT NULL    DEFAULT (now() at time zone 'utc'),
    modified_context              jsonb             NOT NULL    DEFAULT '{}'::jsonb
);
CREATE INDEX book_tenant_status_idx ON book(tenant_id, status);
`;
  await raw.execute(client);
}
