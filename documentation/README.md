# Application guide

See [Start locally](../README.md) and the [development guide](development/quick-start-guide.md) for commands.

## Request identity

`src/runtime/server.ts` installs Helmet, a fresh `nestjs-cls` store, request correlation and session verification before mounting Swagger or Nest routes. A missing, duplicate, malformed, expired or incorrectly signed cookie returns `401`. This includes static Swagger assets, `/docs-json`, `/docs-yaml`, `/health` and unknown paths.

The only credential is `nsk_session`. `src/http/session.ts` pins HS256, issuer `nsk`, audience `nsk-api`, and requires integer `iat` and `exp` plus UUID `tenant_id` and `sub` (effective user). No other claims are accepted. Authentication does not rely on identity headers or unverified token contents. The server accepts unsafe browser requests only from the same origin; non-browser clients may omit browser metadata. Cross-origin writes return `403`.

**Signing authority grants access.** The trusted issuer must verify membership before signing. The development CLI can sign arbitrary tenant/user pairs because it has the key; never expose it to clients. There is no login endpoint, user directory, role hierarchy or impersonation flow. Each verified user may perform all Book operations for the signed tenant. Use an independent, high-entropy `SESSION_SECRET` (at least 32 characters) per environment. Outside local development, use TLS and have the trusted issuer send the cookie with `Secure; HttpOnly; SameSite=Strict; Path=/` and a lifetime no longer than the JWT. The server reads cookies; it does not set or refresh them.

`GET /health` reports process **liveness**, not database readiness. Compose signs a 15-second session for an explicit `PROBE_TENANT_ID` and `PROBE_USER_ID` on each check. These are probe inputs, never a fallback for requests.

## Request and data flow

- `src/modules/app/app.module.ts` connects configuration, dependency injection, exception handling and response timing. `src/modules/app/commander.module.ts` runs database commands without launching HTTP or requiring a session key.
- `src/modules/book/` contains the controller, service, Zod DTOs, repository, selector, compiler and marshallers. Request objects are strict. An attempted `tenant_id` override in a DTO or list query returns `400`.
- The compiler takes ownership and audit identity from the verified context. The selector applies the same tenant and active-status predicates to records and counts. Updates and deletes include tenant, ID and status predicates. Foreign, deleted and missing records return `404`. Deletion removes the row.
- `src/database/` owns migrations, generated types and the development seeder. The PostgreSQL table requires `tenant_id`; the repository enforces isolation. Direct database access is privileged and bypasses that application boundary.
- `src/openapi/` generates OpenAPI 3.1 components from the DTOs. Validation failures include `errors[].detail` and a source pointer. Internal failures do not return diagnostics.

## Local packages

| Directory under `src/packages/` | Purpose |
| --- | --- |
| `context` | Stores only `trace_id`, `idempotency_key`, `impersonator_id`, `tenant_id` and `user_id`. Required identity getters fail closed. The optional impersonator field is not populated by HTTP. |
| `logger` | Nest adapter and Winston structured output with correlation and identity. HTTP logs omit headers, cookies, query strings and bodies. |
| `kysely` | `KyselyModule` creates one PostgreSQL client per application context. The migrator and repositories share that client. `DatabaseConnectorModule` supplies the typed database, connection settings, logger and migration paths. |
| `shutdown` | Drains HTTP connections before closing the database pool. The CLI releases its own client in `finally`. |
| `rich-text` | `sanitizeHtml` with immutable, configurable policies, `removeHtml` for text extraction, `normalizeHref` and `isAllowedHref` for links. `sanitizePlainText` can preserve permitted markup; it is not a tag stripper. |

A GUID `X-Request-ID` is echoed or a fresh one is generated. `X-Response-Time` measures controller handling. An `Idempotency-Key` is available for request correlation only; this starter does not persist keys or deduplicate writes.
