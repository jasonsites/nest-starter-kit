# nest-starter-kit

A standalone NestJS 11 starter with a tenant-scoped Book API, PostgreSQL, Kysely, Zod validation, OpenAPI and Vitest.

## Start locally

Use Node.js 26, npm, Docker with Compose v2 or newer, and a POSIX shell with OpenSSL and curl. Run these commands from the repository root:

```sh
npm ci
export SESSION_SECRET="$(openssl rand -hex 32)"
docker compose up -d --build --wait
docker compose exec api node dist/main.js db:seed
```

Compose starts the API on `127.0.0.1:9000`, migrates the development database on `55432` and starts a separate, disposable test database on `55433`. **Seeding replaces books for both development fixture tenants.** It is optional and never runs automatically.

Keep the same secret exported in this shell for the CLI and Compose. Do not commit it. Changing it invalidates existing sessions; recreate the API container after rotation.

## Make a request

Every route, including health and documentation, requires a verified `nsk_session` cookie. Issue a local, one-hour session for the first fixture user:

```sh
tenant=11111111-1111-4111-8111-111111111111
user=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa
session="$(npm run --silent session -- "$tenant" "$user")"
cookie="${session%%;*}"
base=http://127.0.0.1:9000
curl -fsS -b "$cookie" "$base/health"
curl -fsS -b "$cookie" "$base/domain/books"
curl -fsS -b "$cookie" "$base/domain/books" -H 'Content-Type: application/json' \
  -d '{"data":{"type":"domain_book","attributes":{"title":"The Left Hand of Darkness"}}}'
```

The CLI prints a `Set-Cookie` value, not a login URL. For Swagger UI, open `/docs` on the same host and add `nsk_session` in the browser's developer tools under Cookies. Use only the JWT as its value, path `/`, `HttpOnly`, and `SameSite=Strict`. Reload `/docs`. The initial `401` without a cookie is expected. Use `curl -fsS -b "$cookie" "$base/docs-json"` for the OpenAPI document.

## Check the project

```sh
npm run test:db:migrate
npm run typecheck
npm run test:typecheck
npm run lint
npm run build
npm test
docker compose down
```

The development volume survives `down`; the test database does not. See the [development guide](documentation/development/quick-start-guide.md) for host development, database commands, CRUD examples and testing. The [application guide](documentation/README.md) describes the trust boundary and local packages.
