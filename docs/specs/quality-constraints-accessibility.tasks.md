# Tasks: Accessibility Constraints

> Plan: `docs/specs/quality-constraints-accessibility.plan.md` · Spec: `docs/specs/quality-constraints-accessibility.md`
> Query context7 for each tool's version before configuring it (Storybook 10 addon-a11y and addon-vitest, Vitest 4 browser mode, jsx-a11y flat config, `@axe-core/playwright`, `@lhci/cli`).
> Ask first before adding a dev dependency, changing a colour token beyond the nearest passing shade, or excluding anything from a check.

## PR 1 — Remediation (`fix/accessibility-baseline`)

The tooling in Task 1 stays local; none of it is committed in this PR.

### Task 1: Measure everything

**Acceptance criteria:**
- [ ] Locally, uncommitted: `a11y.test: 'error'` with the WCAG 2.2 AA tags, jsx-a11y `flatConfigs.recommended` for `apps/web` and `packages/ui/src`, a scratch axe scan of the project, document and plot pages and the four dialogs, and Lighthouse on `/login` and `/register`.
- [ ] The Vitest browser Chromium mismatch on linux-arm64 is resolved, and how is noted for PR 2's CLAUDE.md update.
- [ ] The plan's baseline is updated: story counts re-measured, jsx-a11y and page-level axe findings added.
- [ ] Tasks 2–7 are adjusted if the new findings don't fit them.

**Verification:**
- [ ] Each tool runs and reports; the baseline lists every finding it reported.

**Files:** `docs/specs/quality-constraints-accessibility.plan.md`
**Scope:** S

### Task 2: Colour tokens

**Acceptance criteria:**
- [ ] Every `color-contrast` failure is fixed by moving the token to the nearest shade that passes AA (4.5:1 text, 3:1 large text and UI parts), same hue, in both themes.
- [ ] No component gets a one-off colour to pass.
- [ ] The PR description lists each changed token: old/new value, old/new ratio.

**Verification:**
- [ ] No `color-contrast` violation in any story or page scan.
- [ ] Manual: changed tokens viewed in Storybook, light and dark.

**Files:** `packages/ui/src/tailwind.css`
**Scope:** M

### Task 3: Plot grid roles

**Acceptance criteria:**
- [ ] Every `role="rowheader"` / `gridcell` sits inside a `role="row"` inside the grid, or the grid roles are dropped for plain structure if the board isn't a real grid.
- [ ] Keyboard behaviour of the plot board is unchanged.

**Verification:**
- [ ] `plot-plotline-label` and `plot-page` stories pass axe.
- [ ] `pnpm test:web plot`
- [ ] Manual: move a card on the plot board with the keyboard.

**Files:** `apps/web/src/features/plot/components/board/plotline-label.tsx` and the board components that render the rows
**Scope:** S

### Task 4: ARIA misuse in stories

**Acceptance criteria:**
- [ ] `aria-hidden-focus`: no focusable element left inside an `aria-hidden` sibling while a menu or dialog is open. If the cause is Radix itself, it becomes an exception with a reason instead.
- [ ] `aria-valid-attr-value` and `aria-prohibited-attr` fixed at the call sites.
- [ ] The status dropdown's accessible name contains its visible text.

**Verification:**
- [ ] The affected stories pass axe.
- [ ] Web tests that query these elements by role or name still pass (`pnpm test:web` filtered to the changed components).

**Files:** to be listed by Task 1
**Scope:** S

### Task 5: App shell and editor

**Acceptance criteria:**
- [ ] `/login` (and `/register`) and the plot page have one `<main>` landmark.
- [ ] The sidebar account menu trigger's accessible name contains its visible text.
- [ ] The sidebar `SidebarMenu` contains only `SidebarMenuItem` children.
- [ ] The outline "Collapse" button's hit area is at least 24×24 px, with no layout shift in the row.
- [ ] The Plate editor's `contenteditable` has an accessible name.

**Verification:**
- [ ] Lighthouse accessibility is 100 on `/login`, `/register`, the document page and the plot page.
- [ ] `pnpm test:web sidebar-footer-actions outline-row login`

**Files:** `apps/web/src/features/auth/components/login-page.tsx`, `apps/web/src/features/plot/...` (page root), `apps/web/src/features/sidebar/components/sidebar-footer-actions.tsx`, `apps/web/src/features/outline/components/outline-row.tsx`, the editor component
**Scope:** S

### Task 6: `main-editor` story import

**Acceptance criteria:**
- [ ] `main-editor.stories.tsx` loads in the Vitest browser run and passes axe, or the reason it can't is recorded as an exception.

**Verification:**
- [ ] The story file runs in `vitest run --project storybook`.

**Files:** `packages/ui/stories/**/main-editor.stories.tsx` and whatever it fails to import
**Scope:** S

### Task 7: Outline reorder by keyboard

Depends on the spec's open question 1. If the answer is "accepted risk", this task only writes the exception and the follow-up.

**Acceptance criteria:**
- [ ] Outline rows can be reordered with the keyboard (headless-tree's keyboard drag-and-drop), and a row menu offers move up / move down as the single-pointer alternative.
- [ ] Tests first: keyboard reorder and the menu actions persist the new order.

**Verification:**
- [ ] `pnpm test:web outline`
- [ ] `pnpm test:e2e reorder`

**Files:** `apps/web/src/features/outline/components/outline-tree.tsx`, `outline-row.tsx`, their tests
**Scope:** M

### Task 8: PR

**Acceptance criteria:**
- [ ] Every check in the baseline passes locally; `pnpm lint` and `pnpm test:web` pass.
- [ ] No tooling, config or dependency change in the diff.
- [ ] Opened with `Spec: docs/specs/quality-constraints-accessibility.md`, the token table, and any exceptions with their reasons.

## PR 2 — Accessibility constraints (`feat/accessibility-constraints`)

Outline only; detailed when PR 1 merges.

- **Task 9: Rule and docs.** `.claude/rules/accessibility.md` with the spec's six sections, linked from `frontend.md`; `testing.md` matrix rows and DoD item; CLAUDE.md commands, the Chromium note, and the stale `pnpm test` note fixed.
- **Task 10: jsx-a11y lint gate.** `eslint-plugin-jsx-a11y` recommended as errors; a temporary `<div onClick>` fails `pnpm lint`.
- **Task 11: Storybook gate.** `a11y.test: 'error'` with the tags, `packages/ui` `test` script, root `test:storybook`.
- **Task 12: E2E axe gate.** `@axe-core/playwright`, `e2e/tests/a11y.spec.ts` with the shared helper, one test per page and dialog.
- **Task 13: Lighthouse CI.** `@lhci/cli`, `lighthouserc.cjs`, `test:lighthouse`, results to the filesystem only.
- **Task 14: CI jobs.** `accessibility` and `lighthouse` jobs; each goes red on a deliberate violation, then green on the revert.
- **Task 15: Security review and PR.** `/security-review` (new dependencies), PR with the spec link, and the spec's status line updated in the same PR.
