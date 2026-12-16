# AGENTS.md

A [Hono](https://hono.dev) app running on Node.js. The Hono app is `src/app.ts` (default export); `src/index.ts` serves it with `@hono/node-server` on port 3000.

## Run

The commands below are written for npm. If the project has a `pnpm-lock.yaml`, `yarn.lock`, or `bun.lock`, use that package manager instead.

- `npm install`
- `npm run dev` starts the server with tsx in watch mode. It is for humans; do not start it to check your work.
- `npm run build` compiles with tsc to `dist/`; `npm start` runs it.

## Hono CLI

Run `npx hono --help` first, and use the CLI instead of a dev server.
The app is not at the default path, so pass `src/app.ts` to every command: `npx hono routes src/app.ts`.

## Docs

Fetch https://hono.dev/llms.txt to find the page, then fetch it with the `Accept: text/markdown` header, for example `curl -H "Accept: text/markdown" https://hono.dev/docs/guides/best-practices`.

## Drizzle agent tooling

Treat this directory as the shows microservice project root. Before working on Drizzle schema, queries, configuration, or migrations, load [.agents/skills/drizzle/SKILL.md](.agents/skills/drizzle/SKILL.md) and follow its topic files.

Run the project-installed Kit here with `pnpm exec drizzle-kit`. The project-scoped Codex MCP entry is in `.codex/config.toml` and explicitly uses this directory as its working directory. If this checkout moves, update the entry's `cwd`.

The schema is `src/db/schema.ts`, the connection is `src/db/index.ts`, and the Kit config is `drizzle.config.ts`. Use `pnpm db:generate` to write reviewable SQL under `drizzle/`, `pnpm db:check` to check migration history and schema drift, and `pnpm db:migrate` to apply reviewed migrations. Generated migrations replace the previous bootstrap SQL and are the source of truth for new installs.

`pnpm db:ping` checks connectivity without changing data. Development and start scripts load `.env` if present; deployed containers can inject the same `PG*` variables. The database is reached directly at `2.25.88.113:32769`, the KVM's published Docker port. Keep database commands scoped to this microservice's `shows` schema.
