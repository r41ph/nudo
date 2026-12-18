# Tasks: Accessibility Constraints

> Plan: `docs/specs/quality-constraints-accessibility.plan.md` · Spec: `docs/specs/quality-constraints-accessibility.md`
> Query context7 for each tool's version before configuring it (Storybook 10 addon-a11y and addon-vitest, Vitest 4 browser mode, ESLint 9.39 bulk suppressions, jsx-a11y flat config, `@axe-core/playwright`, `@lhci/cli`).
> Ask first before adding a dev dependency or excluding anything beyond a seeded baseline entry. Fix no existing violation here.

## PR — `feat/accessibility-constraints`

### Task 1: Storybook runner

**Acceptance criteria:**
- [ ] The Vitest browser Chromium mismatch on linux-arm64 is resolved without a config workaround, and the fix is noted for CLAUDE.md.
- [ ] `packages/ui` has a `test` script (`vitest run --project storybook`) and the root a `test:storybook` script.
- [ ] `main-editor.stories.tsx` loads in the browser run.

**Verification:**
- [ ] `pnpm test:storybook` runs every story (a11y still `todo`).

**Files:** `packages/ui/package.json`, `package.json`, `main-editor.stories.tsx` and whatever it fails to import
**Scope:** S

### Task 2: Storybook axe gate and baseline

**Acceptance criteria:**
- [ ] `preview.js`: `a11y.test: 'error'`, axe limited to the WCAG 2.2 AA tags.
- [ ] Each failing story turns off only its failing rule ids in `parameters.a11y.config.rules`, seeded from the first run.

**Verification:**
- [ ] `pnpm test:storybook` passes.
- [ ] A temporary new violation in a baselined story fails it.

**Files:** `packages/ui/.storybook/preview.js`, the failing stories
**Scope:** M

### Task 3: jsx-a11y gate and baseline

**Acceptance criteria:**
- [ ] `eslint-plugin-jsx-a11y` `flatConfigs.recommended` as errors for `apps/web/**` and `packages/ui/src/**`, shadcn files still ignored.
- [ ] `eslint-suppressions.json` seeded with `--suppress-all`, limited to `jsx-a11y/*` rules (`--suppress-rule`).
- [ ] Behaviour of a fixed-but-still-suppressed violation checked and documented (unused-suppression error, `--prune-suppressions`).

**Verification:**
- [ ] `pnpm lint` passes; a temporary `<div onClick>` fails it.
- [ ] A commit touching a suppressed file passes pre-commit.

**Files:** `eslint.config.mts`, `eslint-suppressions.json`, `package.json`, `pnpm-lock.yaml`
**Scope:** S

### Task 4: E2E axe gate and baseline

**Acceptance criteria:**
- [ ] `@axe-core/playwright` in `e2e`; `e2e/tests/a11y.spec.ts` with the shared exact-match helper and one test per screen: project, document and plot pages, and the four dialogs.
- [ ] `KNOWN_VIOLATIONS` seeded from the first run.

**Verification:**
- [ ] `pnpm docker:up && pnpm test:db:setup && pnpm test:e2e a11y` passes.
- [ ] It fails on a temporary new violation, and on a listed rule removed from the page.

**Files:** `e2e/package.json`, `e2e/tests/a11y.spec.ts`, `pnpm-lock.yaml`
**Scope:** M

### Task 5: Lighthouse CI and baseline

**Acceptance criteria:**
- [ ] `@lhci/cli`, `lighthouserc.cjs` collecting `/login` and `/register` from `vite preview`, accessibility only, `numberOfRuns: 1`, filesystem upload.
- [ ] Every accessibility audit asserted as `error`, with the failing ones `off` per URL in `assertMatrix`; root `test:lighthouse` script.

**Verification:**
- [ ] `pnpm --filter @nudo/web build && pnpm test:lighthouse` passes; a temporary new violation on `/login` (an unlabelled input) fails it.

**Files:** `lighthouserc.cjs`, `package.json`, `pnpm-lock.yaml`
**Scope:** S

### Task 6: Rule and docs

**Acceptance criteria:**
- [ ] `.claude/rules/accessibility.md` with the spec's six sections, naming the real baseline files; linked from `frontend.md`.
- [ ] `testing.md`: the UI component row requires the story to pass axe, a new row for pages/routes/dialogs requires an `a11y.spec.ts` entry, and the DoD has an accessibility item.
- [ ] CLAUDE.md: the new commands, the Chromium note from Task 1, and the stale `pnpm test` note fixed.
- [ ] Claude Code docs checked for rule frontmatter (`paths`) before writing.

**Verification:**
- [ ] The rule loads when a file under `apps/web/src` is read.

**Files:** `.claude/rules/accessibility.md`, `.claude/rules/frontend.md`, `.claude/rules/testing.md`, `CLAUDE.md`
**Scope:** S

### Task 7: CI jobs

**Acceptance criteria:**
- [ ] `accessibility` job (Postgres service, `pnpm test:db:setup`, Playwright Chromium, `pnpm test:storybook`, `pnpm test:e2e a11y`) and `lighthouse` job (web build, `pnpm test:lighthouse`), no `continue-on-error`.
- [ ] Each job goes red on a deliberate violation pushed to the branch, then green on its revert, both kept in the history.

**Files:** `.github/workflows/ci.yml`
**Scope:** S

### Task 8: Security review and PR

**Acceptance criteria:**
- [ ] `/security-review` (new dependencies); every finding fixed or recorded in the PR.
- [ ] PR opened with `Spec: docs/specs/quality-constraints-accessibility.md`, the success criteria and how each is verified, and the baseline sizes per gate.
- [ ] The spec's status line records the PR, committed into the same PR.
