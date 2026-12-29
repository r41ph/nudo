## Commands

```bash
pnpm dev                   # Start PostgreSQL (waits for healthy), then web + api in parallel
pnpm dev:web               # Web only — no Docker needed
pnpm dev:site              # Marketing site and docs only (port 4321)
pnpm test:web              # Run web tests (Vitest)
pnpm test:api              # Run API unit tests (fast, DB-free)
pnpm test:api:int          # Run API integration tests (needs docker:up + test:db:setup)
pnpm test:db:setup         # Create/migrate the nudo_test database
pnpm storybook             # UI component explorer (port 6006)
pnpm test:storybook        # Every story under axe (Vitest browser mode)
pnpm test:e2e a11y         # Logged-in pages and dialogs under axe (needs docker:up + test:db:setup)
pnpm test:site             # Marketing site behind the production nginx config (needs docker:up + test:db:setup)
pnpm --filter @nudo/web --filter @nudo/site build && pnpm test:lighthouse   # Public pages under Lighthouse
pnpm lint                  # Lint entire monorepo (includes jsx-a11y)
pnpm db:migrate            # Run pending migrations (requires docker:up)
pnpm docker:up             # Start PostgreSQL and wait until it accepts connections
pnpm audit --prod --audit-level=high   # Dependency gate (same as CI)
```

The Storybook, e2e and Lighthouse commands run in Playwright's Chromium. If one fails because the browser executable doesn't exist (usually after a Playwright bump), run `pnpm --filter @nudo/e2e exec playwright install chromium`; don't pin a browser path in the config.

After changing `overrides` in `pnpm-workspace.yaml`, delete `node_modules/.pnpm-workspace-state-v1.json` before `pnpm install`; pnpm 11.3 doesn't detect override changes and skips resolution.

## Deploy

Production runs on Dokploy: `apps/api/Dockerfile` and `apps/web/Dockerfile`,
built from the repo root, with Postgres as a Dokploy service. The setup and
runbook are in [`docs/deploy.md`](docs/deploy.md). Two things to keep in mind:

- The API container runs pending migrations on start, so a broken migration
  fails the deploy.
- When an app starts depending on another workspace package, that package's
  `package.json` and source have to be added to the app's Dockerfile `COPY`
  lines too.

- The web image holds two builds, the app and the marketing site. A new
  top-level path in the app must be added to `apps/web/nginx.conf`, or the
  site answers it with a 404.

## Marketing site

`apps/site` is a static Astro site: the home page and the docs, in English and
Spanish. It shares only `packages/ui/src/tailwind.css` with the app.

- **Copy** lives in `src/content/<locale>/`; short interface strings in
  `src/i18n/`.
- **To add a guide,** create `src/content/<locale>/docs/<slug>.md` in every
  language, or the build fails. The sidebar, previous/next links, docs home and
  sitemap pick it up. Guides are plain Markdown: raw HTML fails the build.
- **Pictures** go in `src/assets/media/` and use normal Markdown image syntax,
  with the title as the caption. An `.mp4` becomes a clip and needs a
  `<name>.poster.webp` beside it. `src/lib/media.ts` sets how each one looks on
  phones.
- **In development,** links to the app redirect to port 5173. The two dev
  servers don't share storage, so the header always says **Log in** there; use
  `pnpm test:site` to see it signed in.

## Feature Workflow

You execute features following this lifecycle. **Before you start,** the human
decides if the change is trivial (docs-only, config, typos) and commits it
directly to `main`, or non-trivial and needs a branch + PR.

**For non-trivial changes (features, logic, UI):**

1. **Worktree.** Work in a git worktree for this feature (the human may set this
   up, or you can create one from the main checkout's root:

   ```bash
   git fetch origin && git worktree add -b feature-name ../nudo-worktrees/feature-name origin/main
   git ls-files -oi --exclude-from=.worktreeinclude | xargs -I{} cp {} ../nudo-worktrees/feature-name/{}
   ```

   Always create them in `../nudo-worktrees/` with these commands. Claude Code's
   built-in worktrees go to `.claude/worktrees/`, which ESLint and Prettier
   would scan from the main checkout.

   The second line copies the gitignored files listed in `.worktreeinclude`
   (the `.env` files). Plain `git worktree add` ignores that file; only
   worktrees created by Claude Code get them copied automatically.
   Worktrees keep branch state isolated so file changes don't leak across
   features. Never work on a shared branch.

2. **Read the source of truth.** A feature is grounded in **either** a spec
   (`docs/specs/<feature>.md`) **or** a design handoff
   (`docs/design-handoffs/<feature>/` — see below). If neither exists, ask the
   human before proceeding — the feature should have been specced or handed off
   first.
3. **Implement from it.** Build exactly what the spec / handoff requires. If you
   discover it is incomplete or wrong, flag it before coding further.
4. **TDD.** Write failing tests first for logic and bug fixes (regression test
   before the fix). Satisfy every test layer the [required-tests
   matrix](.claude/rules/testing.md) mandates — unit + integration always;
   e2e only for cross-cutting user journeys.
5. **Storybook stories.** Ship `*.stories.tsx` for every new or changed UI
   component, covering meaningful states. Skip for API-only work.
6. **Error handling.** Never swallow errors. Web: surface failures to the user
   (SaveBar, error states). API: return correct status codes (400/401/404/409…)
   with no internals leaked. See `frontend.md` / `api.md` rules.
7. **Update docs.** If behavior, APIs, commands, or env vars change, update
   `CLAUDE.md` and `.claude/rules/*` if conventions changed.
8. **Security review.** If the change touches auth, RLS, migrations, input
   handling or dependencies, run `/security-review` (or the
   `agent-skills:security-auditor` agent) before opening the PR. Fix each
   finding or record why not in the PR. See `.claude/rules/security.md`.
9. **Finalize the PR.** When all changes are committed, push the branch and open
   the PR. Point the PR description at the source of truth
   (`Spec: docs/specs/<feature>.md` or
   `Design handoff: docs/design-handoffs/<feature>/README.md`). Then record the
   PR URL back in that doc (`> Status: <state> (PR #NN — <url>)`) and commit it
   into the same PR. The doc and PR must link to each other.

**Feature is done** when the [testing DoD](.claude/rules/testing.md) passes and
the spec or handoff (if one exists) links to the PR.

**For trivial changes** (docs, config, typos): the human commits directly to
`main`. You don't handle these.

**Design-handoff workflow.** Some features arrive as a **design handoff** instead
of a written spec: a prototype plus a scope doc produced in Claude design, then
implemented here in Claude Code. They are two ends of one pipeline — the handoff
is the _what/why_, the implementation is the _how_.

- **Location:** one bundle per feature under `docs/design-handoffs/<feature>/`.
- **Authoritative:** the bundle's `README.md` — its "what changes vs. current
  code" scope table is the contract. The prototype files (HTML / Babel JSX) are
  a **visual reference, not code to copy**: restyle/extend the existing codebase
  with its own patterns and components, changing as little as possible.
- **Frozen:** a committed handoff is a point-in-time reference; don't update it
  as the implementation evolves. Capture later changes in the PR or a spec.
- **Linking:** commit the bundle (a `docs:` commit) and reference it from the PR
  like a spec (`Design handoff: docs/design-handoffs/<feature>/README.md`).

## Path Aliases

- `#api/*` → `apps/api/src/*`
- `@web/*` → `apps/web/src/*`
- `@site/*` → `apps/site/src/*`
- `@ui/*` → `packages/ui/src/*`

Always use these; never use relative paths across packages.

`#api/*` is a Node subpath import (`apps/api/package.json` → `"imports"`), not a
tsconfig path, so compiled `node dist/` can resolve it. Its `development`
condition points at `src/`; anything that runs API source with `tsx` must pass
`--conditions=development` (the package scripts already do).

## Library APIs

Before writing or changing code that uses a library's API, look it up in context7 for the version this repo installs (check the workspace's `package.json`). APIs change between versions, and training data is often out of date or for another version.

1. `mcp__context7__resolve-library-id` — resolve the library
2. `mcp__context7__query-docs` — query the specific topic

## Components

- Use `@ui/components/ui/*` components first
- To add a missing component: `npx shadcn@latest add <component>` (targets `packages/ui/components.json`)
- Never use raw `<button>`, `<input>`, or `<label>` when a UI component exists

## Testing

See `.claude/rules/testing.md` for the **required-tests matrix** (change type →
mandated layers) and the **feature definition-of-done** — every change must
bring the test layers its type requires. The rule auto-loads when you read test
files under `apps/web/src` or any file under `apps/api/src`.

- Only run tests related to the files changed — never the full suite unless explicitly asked.
- Filter by filename (no extension needed): `pnpm test:web save-bar draft-section` (or `pnpm test:api <filter>`)
- Vitest matches the filter against the full file path, so a partial name is enough.
- API integration tests (`*.integration.test.ts`) run via `pnpm test:api:int`
  and need Docker up + `pnpm test:db:setup` (they hit the `nudo_test` database,
  never the dev DB). Plain `pnpm test:api` stays unit-only and DB-free.

## Conventions

- Filenames: kebab-case. Components: PascalCase.
- Config values go in `constants/` dirs with domain-specific files (e.g., `toolbar.constants.ts`)
- Conventional Commits format: `feat:`, `fix:`, `refactor:`, etc.
- Do not include `Co-Authored-By:` lines in commits

## Comments

Comments explain **why**, never **what**. Write one only when a reader with the
code in front of them would still be missing something: a constraint, a
trade-off, a workaround, a non-obvious dependency, a regression being locked.

- No restating the code, no layout or class-list narration, no section
  banners (`// ── Mutations ──`), no describing what a story or test shows —
  its name does that.
- No commented-out code. Delete it; git has it.
- Default to zero. If a comment reads as a summary, drop it. If it reads as
  a reason, keep it short — one or two lines beats a doc block.
- JSDoc on props/params only when the name genuinely can't carry the meaning.

## AI tool configuration

Always query the official Claude Code documentation before creating or modifying any Claude configuration files. Do not rely on training data for this — conventions change between versions.

## Local Hooks

Husky runs checks at commit and push time. Don't manually re-run what the hooks already cover — wasted tokens.

**Pre-commit** (`.husky/pre-commit` → lint-staged on staged files only):

- prettier `--write`
- eslint via `eslint.config.precommit.mts` (adds `no-console` / `no-debugger` as errors)
- secretlint (preset-recommend rules)

**Pre-push** (`.husky/pre-push`):

- commitlint on the commits being pushed (new branch: range from `merge-base` with `origin/main`; existing branch: range from last pushed commit)
- `pnpm typecheck` across `apps/web` and `apps/api` (covers `packages/ui` transitively via `apps/web`'s `tsc -b`)

**WIP commits are allowed.** Conventional Commits are enforced at push time, not commit time. Don't fight this — commit `wip` freely if helpful and assume the user will `rebase -i` before pushing. Don't preemptively block or rewrite their `wip` commits.

**`--no-verify` is an escape hatch, not a default.** Never bypass hooks for committed work without explicit user instruction.

**Config files** (modify these to if instructed to change hook behavior):

- `.husky/pre-commit`, `.husky/pre-push` — hook scripts
- `eslint.config.precommit.mts` — extends base ESLint config with stricter pre-commit rules
- `commitlint.config.mjs` — Conventional Commits config
- `.secretlintrc.json` — secretlint rule preset
- `.secretlintignore` — files secretlint should skip (e.g., `.env.example`, lockfile)
- `package.json` — `lint-staged` block (which globs run which checks)

## Maintenance

If you encounter a non-obvious command, convention, or gotcha that isn't covered by context7 and would cause mistakes without being documented, propose an addition to this file. Do not add anything discoverable from reading the code.
