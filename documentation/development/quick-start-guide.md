# Development guide

Start with [the root setup](../../README.md). Compose uses public images, its own network and loopback port bindings. Use `docker compose logs -f api` for JSON logs and `docker compose up --watch` to rebuild on source changes.

## Run Nest on the host

Use the same exported `SESSION_SECRET` for the server and the session CLI. Stop the containerized API first if it already owns port 9000.

```sh
docker compose stop api
docker compose up -d --wait postgres postgres-test
npm run db:migrate
APP_ENV=development npm run db:seed
npm run start:dev
```

For compiled execution, use `npm run build && npm run start:prod`. Send `SIGTERM` or `SIGINT` to the Node process for graceful shutdown. Build the runtime-only container with `docker build --target prod -t nest-starter-kit:local .`. It requires a signing key and a reachable, migrated database; it does not seed or migrate on startup.

The host process reads exported environment variables, not an implicit dotenv file. Defaults in `src/config/configuration.ts`:

| Variable | Local value |
| --- | --- |
| `API_PORT` | `9000` |
| `POSTGRES_HOST`, `POSTGRES_PORT` | `127.0.0.1`, `55432` (`postgres:5432` inside Compose) |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | `nsk` each; local development only |
| `APP_ENV` | Falls back to `NODE_ENV`, then `unknown` |
| `APP_SHUTDOWN_TIMEOUT` | HTTP drain timeout in milliseconds, `10000` |
| `LOGGER_FORMAT`, `LOGGER_LEVEL` | `json`, `info`; use `styled` for console formatting |
| `PGCONN_POOL_MIN`, `PGCONN_POOL_MAX` | `0`, `10` |
| `PGCONN_CONNECTION_TIMEOUT_MS`, `PGCONN_IDLE_TIMEOUT_MS`, `PGCONN_STATEMENT_TIMEOUT_MS` | `10000`, `30000`, `30000` |

## Database workflow

The database commands build the app and dispatch to a short-lived Nest application context. Always check the target before running rollback, reset or seed commands. Use only a disposable development or test database.

```sh
npm run db:migrate:make -- add_book_field
# Edit the new TypeScript migration under src/database/migrations/.
npm run db:migrate
POSTGRES_DB=nsk POSTGRES_USER=nsk POSTGRES_PASSWORD=nsk \
  POSTGRES_HOST=127.0.0.1 POSTGRES_PORT=55432 npm run db:codegen
```

Review `src/database/database.ts` after generation. Use `db:migrate:down -- 1` or `db:migrate:up -- 1` with `npm run` for one step. `npm run db:migrate:earliest` reverts all migrations. `db:reset` clears books belonging to the two fixture tenants only. `db:seed` clears and repopulates those tenants in a transaction. Both require `APP_ENV=development` or `test`.

| Seed title | Tenant UUID | User UUID |
| --- | --- | --- |
| Dune | `11111111-1111-4111-8111-111111111111` | `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa` |
| Foundation | `22222222-2222-4222-8222-222222222222` | `bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb` |

## Read, update and delete

Use `base` and `cookie` from the [session example](../../README.md). Set `id` to the `data.id` returned by the create request.

```sh
curl -fsS -b "$cookie" "$base/domain/books/$id"
curl -fsS -b "$cookie" -X PATCH "$base/domain/books/$id" \
  -H "Origin: $base" -H 'Content-Type: application/json' \
  -d "{\"data\":{\"type\":\"domain_book\",\"id\":\"$id\",\"attributes\":{\"title\":\"The Dispossessed\"}}}"
curl -fgsS -b "$cookie" "$base/domain/books?filter[title][ilike]=Dispossessed&page[limit]=5&sort[0][created_on]=asc"
curl -fsS -b "$cookie" -X DELETE "$base/domain/books/$id"
```

The patch ID must match the path. Before deleting, repeat the read with a cookie issued for the other fixture pair to verify that a foreign book returns `404`. Delete returns `204`. List totals are tenant-local. `page[limit]` defaults to 20 and accepts 1–100; `page[offset]` defaults to 0.

## Vitest and verification

Run `npm run test:db:migrate` after starting a fresh test container, then `npm test`. The test prefix selects `nsk_test` on loopback port `55433` (`TEST_POSTGRES_PORT` overrides the host port) and Vitest generates its own signing key. Spec files run serially against real PostgreSQL. Do not run simultaneous suites against the same database. Stopping `postgres-test` discards its contents.

Use `npm test -- src` for unit tests, `npm test -- test/integration` for integration tests, `npm run test:watch` during development, or `npm run test:cov` for coverage. Run both `npm run typecheck` and `npm run test:typecheck` in addition to lint and build: Vitest's decorator metadata transform does not check types.
