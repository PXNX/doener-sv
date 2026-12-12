# AGENTS.md

## What this repo is

A SvelteKit 3 + Svelte 5 (runes) app for discovering and rating döner spots, running on Bun and
deploying to Vercel.

- `src/routes` - pages and endpoints; `src/lib/components` - shared UI.
- Postgres through Drizzle ORM (`src/lib/server/schema.ts`, `drizzle/` migrations).
- Images in Backblaze B2 through `src/lib/server/backblaze.ts`.
- Styling is Tailwind CSS 4 + daisyUI with the custom `doener` theme in `src/app.css`. Prefer
  daisyUI and Tailwind classes over one-off CSS.
- i18n lives in `src/lib/i18n` (English and German).
- Unit tests are in `tests/` (Vitest), end-to-end tests in `tests/e2e/` (Playwright).

## Language

Write everything in English: code, comments, commit messages, docs and replies. German appears only
in user-facing translations (`src/lib/i18n/messages.ts`).

## Commits and pushing

Commit in small, logical steps, but **do not push after every commit**. Pushing `main` deploys the
site, so push once a batch of related work is finished and verified (`bun run ci` passes), not per
commit.

Every push to `main` starts a Vercel deployment. Pushing many times in quick succession hits
Vercel's rate limits, and the later CI runs and deployments then fail. Batch several commits into
one push, and wait for that deployment to finish before the next push.

### Commit messages

Every commit must use this exact format:

```
type(scope): What was changed
```

- `type` is one of: `feat`, `fix`, `perf`, `docs`, `style`, `refactor`, `test`, `chore`, `build`, `ci`. Use `perf` for changes that only make something faster or lighter.
- `scope` is required and names the affected area (for example `site`, `search`, `detail`, `review`, `admin`, `i18n`, `maps`, `mock`, `tests`, `deps`, `css`).
- The description starts with a capital letter, is one line, and says what changed: `Add`, `Fix`, `Move`, `Remove`, `Update`.
- No merge-style or free-form messages such as `update`, `wip`, or `fix stuff`.

Examples:

```
feat(site): Add a desktop sidebar and mobile drawer
fix(search): Keep unrated spots at the end of the ranking
docs(changelog): Group entries by UTC day
chore(deps): Bump dependencies and pin TypeScript 6.0.3
```

## Formatting and linting

Use `bun fmt` to format and `bun lint` to lint; don't call prettier or eslint directly. Both scripts
already run through `bun --smol` to keep memory use low. `bun run fmt:check` checks formatting
without writing.

## Changelog

`src/lib/changelog.ts` is for users. List only what people notice on the site, in the apps or in the
bots, in plain words. Leave out internals: backend services, APIs, refactors, tooling, tests and
deployment.

- One entry per UTC day: merge new changes into the day's existing release object instead of adding
  a second one with the same date (dates are used as keys and anchors).
- No SemVer releases: don't bump `package.json` or add "Release version x" commits. Just keep the
  daily changelog entries and commit features normally.

## SvelteKit notes (Kit 3)

- `$app/environment` does not exist; import from `$app/env` (`browser`, `building`, `dev`) and
  `$app/state` (`page`, `navigating`, `updated`).
- `navigating` is never `null` - it is an object of getters that return `null` while idle. Test
  `navigating.to`, not `if (navigating)`.
- Prerendered pages cannot access `page.url.searchParams` (the build fails with
  `url_search_unavailable_prerender`). Guard the initial read with `building`, not `browser`, so
  normal SSR keeps the params:
  `const params = building ? new URLSearchParams() : page.url.searchParams`.
- `goto(url, { replaceState: true })` is deprecated; use `{ replace: true }`.
- `Handle` comes from `@sveltejs/kit/hooks`, not `@sveltejs/kit`.
- Config lives in the `sveltekit({...})` plugin in `vite.config.ts`; there is no `svelte.config.js`.
- `$lib` is kept working through an alias in `vite.config.ts`. New code may use it as before.
- The service worker imports `$app/manifest`, `$app/env` and `$app/paths`, not `$service-worker`.
- Prefer client-side navigation (`goto`) for internal links over `window.location.href`, which
  forces a full reload.

## Testing and builds

- Use `bun --smol run <script>` for memory-heavy runs (svelte-check, vite, tests) on smaller machines.
- To open signed-in pages locally, start the dev server with `MN_DEV_AUTH=<role>` (for example
  `MN_DEV_AUTH=admin bun run dev`). It fakes a signed-in viewer and is only honoured in `vite dev`,
  never in a production build.
- Run one heavy job at a time (check, test, build) - don't run several suites in parallel.
- The Playwright config points at the dev server on port 5188 and reuses an already running server
  outside CI. Leftover dev servers from aborted runs can break the next run - check and kill strays
  before retrying.
- Before pushing: `bun run ci` (check, lint, format check, unit tests, build).

## Browser previews

When a change needs visual verification, use the in-app preview tools (Code Mode `t3-code-*` tools),
not Playwright or another browser automation library.

1. Start the dev server in the background: `bun --smol run dev` from the repo root. The dev port is
   `5188` in `vite.config.ts` (`http://localhost:5188/`); a CLI `--port` still overrides it.
2. Open a preview tab: `preview_open({ url: "http://localhost:5188/", open: true, reuseExistingTab: false })`
   (or `target: { kind: "environment-port", port: 5188 }`). Keep the returned `tabId`.
3. After navigation or actions settle, snapshot: `preview_snapshot({ tabId, includeImage: true, save: true })`
   for a screenshot (save returns a file path). Use `includeImage: false` when only DOM/text/accessibility
   data is needed.
4. Interact with `preview_act` (click/type/press/scroll) using `aria-ref` locators from the snapshot;
   re-snapshot after refs expire (navigation or a new snapshot).
5. Close the tab you opened when done with `t3_preview_close({ tabId })`, and stop the dev server.

For quick non-visual checks, `curl -s -o /dev/null -w "%{http_code}" http://localhost:5188/` is enough;
use the browser preview for rendered UI and animation checks.

Every UI change gets a visual check before it is pushed, across viewports, not just the default one:

- Sweep at least a narrow phone (320-360 px wide, portrait), a phone in landscape, a tablet (768 px)
  and a desktop (1280 px) with `preview_resize` (`mode: "freeform"` takes an explicit width and height).
- At each size check `document.documentElement.scrollWidth - innerWidth`: it must be 0 on every page
  you touched, or horizontal layout is broken.
- Measure instead of guessing: read element boxes, computed styles and text with `preview_evaluate`,
  and hide or restyle candidates live in the page to pin a culprit down before editing source.
- Common culprits seen here: `auto` grid tracks growing to max-content (force `minmax(0, 1fr)`),
  `fieldset`'s default `min-width: min-content`, absolutely positioned `sr-only` inputs escaping a
  scroll container (make the pill `relative`), and flex items missing `min-w-0`.
- Also check an empty/error state and the page at both ends of its content (few and many rows) where
  the page has lists.
- Report what was measured (viewport, overflow, key boxes), not just "looks fine".
