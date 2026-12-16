# Shows service

Hono on Node.js with Drizzle ORM and PostgreSQL. Run all commands in this directory (`services/shows-service`), the microservice root. Use Node.js 22.12+ and pnpm.

## Local database connection

PostgreSQL runs in Docker on the Hostinger KVM. Connect directly to `2.25.88.113:32769`; Docker forwards the KVM's port `32769` to the container's port `5432`.

Copy `.env.example` to `.env` if needed, and enter your PostgreSQL credentials there. `PGHOST` is a hostname or IP, not an HTTP URL. Use `PGHOST=2.25.88.113`, `PGPORT=32769`, and `PGSSLMODE=disable` for the current server, which does not support PostgreSQL TLS. Keep `.env` out of Git. A server configured for PostgreSQL TLS can instead use `PGSSLMODE=verify-full` with a certificate trusted by Node.js.

```bash
pnpm install --frozen-lockfile
pnpm db:ping
pnpm dev
```

Development and start scripts load `.env` if present. Restart the shows service after changing connection variables. Container deployments can inject the same environment variables without an env file. When Hono and PostgreSQL share a Docker network, use the database's network hostname and port `5432` instead of the public address.

## Schema and migrations

`src/db/schema.ts` defines `shows.listings` from `frontend/src/components/PostShowModal.vue`:

| Form field | Database column | Type |
| --- | --- | --- |
| `headliner` | `headliner` | required text |
| `supportingBands` | `supporting_bands` | text array, defaults to `[]` |
| `flyerUrl` | `flyer_url` | optional text; absent/blank values are stored as `NULL` |
| `date` | `show_date` | required date, returned as `YYYY-MM-DD` |
| `venue` | `venue` | required text |
| `city` | `city` | required text |
| `state` | `state` | required text |

An identity primary key identifies each listing. Nullable `published_at` retains the existing draft/publication behavior. Supporting bands retain their order and have no fixed two-band limit. Input validation still belongs at the API boundary when a create endpoint is added.

```bash
pnpm db:generate --name describe_change
pnpm db:check
# Review the generated drizzle/*/migration.sql before applying it.
pnpm db:migrate
```

Commit migration SQL and snapshots together. Kit's migration history is stored in `drizzle.__drizzle_migrations`. The generated migrations replace the previous bootstrap SQL and are the source of truth for new installs.

`GET /shows` returns published listings from today onward in `America/New_York`, ordered by date and ID. The response is `{ shows: [...] }`; each show includes all modal fields plus `id`, `likeCount`, the current browser's `liked` state, and the original `showDate` alias.

## Likes

`PUT /shows/:id/like` likes a published show; `DELETE /shows/:id/like` removes that browser's like. Both return `{ show: { id, likeCount, liked } }`. Repeating either request is idempotent. Invalid IDs return 400; missing or unpublished shows return 404.

The service issues a random `shows_visitor` cookie with `HttpOnly`, `SameSite=Lax`, and a one-year lifetime. The cookie is marked `Secure` for HTTPS (including an HTTPS `X-Forwarded-Proto` from the reverse proxy). Browser requests use the same-origin `/api` proxy locally. Production browsers call `https://api.flhcshows.com` with credentials included; CORS allows `https://flhcshows.com` and `https://www.flhcshows.com`, which share the cookie's site with the API. Responses are marked `Cache-Control: no-store` because liked state is visitor-specific.

`shows.listing_likes` stores one active like per listing/visitor pair, enforced by its composite primary key. Totals are counted from those rows, rather than maintaining a separate counter that can drift. Like/unlike transactions lock the listing row to serialize concurrent changes, and deleting a listing cascades to its likes. The seed command preserves likes on matching listings.

This is anonymous browser tracking, not an account-based unique-person count: another browser, cleared cookies, or an expired cookie creates a new visitor identity. Clearing a cookie does not remove an existing like; unliking does.

## Submitting shows

`POST /shows` accepts the modal fields as JSON, trims text and band names, validates required fields, calendar dates, and HTTP(S) flyer URLs when supplied, and publishes the new listing immediately. Supporting bands may be omitted or empty. The flyer URL is optional; omitted, null, empty, or whitespace-only values are stored and returned as `null`. IDs and publication timestamps are server-controlled. Success returns HTTP 201 with `{ show: {...} }`. Invalid JSON returns 400, invalid fields return 422 with `{ error, fieldErrors }`, unsupported content types return 415, and bodies over 64 KB return 413. Database failures return a generic JSON error with 503.

The frontend fetches `/api/shows` through Vite's development proxy to this service on port 3000. Its modal waits for a successful save before clearing the form, retains drafts on errors, and refreshes the list after submission. Production builds call `https://api.flhcshows.com/shows` directly, with CORS preflights handled before the visitor-cookie middleware and routes.

## Seed the supplied shows

```bash
pnpm db:seed
```

Seeds Haywire 617 (February 26, 2027, Skatepark Of Tampa) and Blood & Breath Festival (February 20, 2027, The Noise Box), including the festival's 13-band lineup and verified public images. Both are published immediately. The seed runs in a transaction, matches listings by title/date/venue/location, and updates a match rather than creating another copy. Rerunning unchanged seed data is a no-op. The current schema stores dates, not event start/end times or ticket links.

## Tests

```bash
pnpm test
```

The API tests run without database credentials and cover normalization, arbitrary supporting-band lists, validation, request limits, JSON responses, database failures, visitor cookies, like/unlike requests, duplicate likes, and per-browser liked state.

## Build

```bash
pnpm build
pnpm start
```

### Vercel

Set the Vercel project root directory to `services/shows-service` and select the Hono framework preset. Use `pnpm build` as the build command and leave the output directory at the framework default. Vercel detects `src/app.ts`, which exports the Hono app; `src/index.ts` remains the standalone Node server.

Configure the PostgreSQL variables from `.env.example` in the project's Vercel environment settings. Local `.env` files are ignored by Git and are not deployed.

The explicit `typeRoots` in `tsconfig.json` keeps Node type resolution relative to this service when Vercel's TypeScript 7 compiler creates a temporary config outside the project directory.

## Drizzle agent tooling

Project-local `drizzle-orm` and `drizzle-kit` are pinned to `1.0.0-rc.6`. The bundled skill lives in `.agents/skills/drizzle/`, and the Codex MCP entry is in `.codex/config.toml`.

Open this directory as the Codex project root and start a new session to load the skill and MCP server. Complete the project trust prompt if shown, then check `/mcp` for `drizzle`. The MCP entry uses an absolute `cwd`; update it if the checkout moves.

```bash
pnpm exec drizzle-kit --version
pnpm exec drizzle-kit skills version
pnpm exec drizzle-kit skills
```

A useful first agent task:

```text
Use the drizzle skill to inspect my Drizzle schema and config. Explain the
migration workflow this project uses. Do not change files or the database.
```
