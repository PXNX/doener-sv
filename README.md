# Döner Rating

A community map for discovering and rating döner spots across Europe. Built with SvelteKit 3,
Svelte 5, Tailwind CSS 4 and daisyUI, running on Bun and deployed to Vercel.

## Developing

```bash
bun install
bun run dev
```

The dev server runs on [http://localhost:5188](http://localhost:5188).

### Mock mode (no database or storage needed)

Every screen can run against an in-memory Postgres (PGlite) with seed data and placeholder images:

```bash
MOCK_DB=1 bun run dev
# or fake a signed-in viewer as well:
MOCK_DB=1 MN_DEV_AUTH=admin bun run dev
```

`MN_DEV_AUTH` accepts any role string; `admin` unlocks the admin screens. It is ignored in
production builds. Without mock mode the app reads `DATABASE_URL`, the `BACKBLAZE_*` storage
variables and the `GOOGLE_*` OAuth variables from the environment (see `src/env.ts`).

## Scripts

| Script                          | What it does                                       |
| ------------------------------- | -------------------------------------------------- |
| `bun run dev`                   | Vite dev server on port 5188                       |
| `bun run build`                 | Production build (Vercel adapter)                  |
| `bun run preview`               | Preview the production build                       |
| `bun run check`                 | `svelte-check` with the native TypeScript compiler |
| `bun fmt` / `bun fmt --check`    | Format / verify formatting (Bun built-in)          |
| `bun lint`                      | Lint (Bun built-in)                                |
| `bun run test`                  | Vitest unit and component tests                    |
| `bun run test:e2e`              | Playwright end-to-end tests                        |
| `bun run ci`                    | check + lint + format check + tests + build        |

Formatting and linting use Bun's built-in formatter and linter (`bun fmt`, `bun lint`), and memory-heavy scripts run through `bun --smol`.

## Project layout

- `src/routes` - pages and endpoints
- `src/lib/components` - shared UI, including the responsive `Sidebar`
- `src/lib/server` - database, storage, auth and pure aggregation helpers
- `src/lib/i18n` - English and German messages
- `tests` - Vitest tests, with `tests/components` for rendered components
- `drizzle` - SQL migrations

## Changelog

User-facing changes live in [`src/lib/changelog.ts`](src/lib/changelog.ts) and are shown at
`/changelog`. One entry per UTC day, no version numbers.
