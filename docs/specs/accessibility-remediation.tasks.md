# Tasks: Accessibility Remediation

> Plan: `docs/specs/accessibility-remediation.plan.md` · Spec: `docs/specs/accessibility-remediation.md`
> Work under `.claude/rules/accessibility.md`. Ask first before changing a colour token beyond the nearest passing shade, or turning a violation into a permanent exception.

Each task is its own PR and removes its baseline
entries in the same commit as the fix. Files are from the 2026-12-08
measurement; re-check them against the seeded baseline.

### Task 1: App shell and editor

**Acceptance criteria:**
- [x] `/login` (and `/register`) and the plot page have one `<main>` landmark.
- [x] The sidebar account menu trigger's accessible name contains its visible text.
- [x] The sidebar `SidebarMenu` contains only `SidebarMenuItem` children. (Removed: the outline is a tree, not a list.)
- [x] The outline "Collapse" button's hit area is at least 24×24 px, with no layout shift in the row.
- [x] The Plate editor's `contenteditable` has an accessible name.
- [x] Their Lighthouse, e2e and lint baseline entries are removed.

**Verification:**
- [x] `pnpm test:lighthouse`, `pnpm test:e2e a11y`, `pnpm lint`
- [x] `pnpm test:web sidebar-footer-actions outline-row login`

**Files:** `apps/web/src/features/auth/components/login-page.tsx`, the plot page root, `apps/web/src/features/sidebar/components/sidebar-footer-actions.tsx`, `apps/web/src/features/outline/components/outline-row.tsx`, the editor component, the baseline files
**Scope:** S

### Task 2: ARIA misuse

**Acceptance criteria:**
- [x] `aria-hidden-focus`: no focusable element left inside an `aria-hidden` sibling while a menu or dialog is open. If the cause is Radix itself, it becomes an exception with a reason instead (ask first). (Radix itself: recorded as an exception for open-menu stories.)
- [x] `aria-valid-attr-value` and `aria-prohibited-attr` fixed at the call sites.
- [x] The status dropdown's accessible name contains its visible text.
- [x] Their story overrides are removed.

**Verification:**
- [x] `pnpm test:storybook` for the affected stories.
- [x] Web tests that query these elements by role or name still pass (`pnpm test:web` filtered to the changed components).

**Files:** from the seeded baseline
**Scope:** S

### Task 3: Plot grid roles

**Acceptance criteria:**
- [x] Every `role="rowheader"` / `gridcell` sits inside a `role="row"` inside the grid, or the grid roles are dropped for plain structure if the board isn't a real grid. (The board already had them; only the isolated stories lacked a table. The empty corner became a cell, so headers match their columns.)
- [x] Keyboard behaviour of the plot board is unchanged.
- [x] The plot stories' overrides and the plot page's e2e entries are removed.

**Verification:**
- [x] `pnpm test:storybook` for `plot-plotline-label` and `plot-page`; `pnpm test:e2e a11y`
- [x] `pnpm test:web plot`
- [x] Manual: move a card on the plot board with the keyboard.

**Files:** `apps/web/src/features/plot/components/board/plotline-label.tsx` and the board components that render the rows
**Scope:** S

### Task 4: Colour tokens

**Acceptance criteria:**
- [x] Every `color-contrast` failure is fixed by moving the token to the nearest shade that passes AA (4.5:1 text, 3:1 large text and UI parts), same hue, in both themes. (Except the faded drag ghosts: recorded as an exception.)
- [x] No component gets a one-off colour to pass.
- [x] The PR lists each changed token: old/new value, old/new ratio.
- [x] Every `color-contrast` baseline entry is removed. (The Storybook baseline is empty, so `known-violations.ts` is deleted.)

**Verification:**
- [x] `pnpm test:storybook`, `pnpm test:e2e a11y`
- [x] Manual: changed tokens viewed in Storybook, light and dark.

**Files:** `packages/ui/src/tailwind.css`, the baseline files
**Scope:** M

### Task 5: Outline keyboard access and remaining gaps

Two PRs: the outline (first three criteria), then the remaining gaps.

**Acceptance criteria:**
- [x] Tests first: keyboard reorder and the menu actions persist the new order; Enter on a focused outline row opens its document.
- [x] Outline rows can be reordered with the keyboard (headless-tree's keyboard drag-and-drop), and a row menu offers move up / move down as the single-pointer alternative. (Separators get the row menu too, replacing their rename and delete buttons.)
- [x] A focused outline row can be opened (document, folder) or folded (separator) with the keyboard, and the `outline-tree.tsx` lint suppressions are removed.
- [x] The login error and the SaveBar's status are announced through a live region.
- [x] The document page has one `<main>` landmark while loading, on error and when the document isn't found. So does the empty project page, in all its states.
- [x] The `document-inspector` (component and test) and `plot-minimap` lint suppressions are fixed and removed. (The minimap's frame became a slider, which screen readers pass the arrow keys to.)

**Verification:**
- [ ] `pnpm test:web outline login save-bar document-page document-inspector plot-minimap`
- [ ] `pnpm test:e2e reorder`, `pnpm test:e2e a11y`, `pnpm lint`
- [ ] `pnpm test:storybook` for the changed components; `pnpm test:lighthouse` (login changed)

**Files:** `apps/web/src/features/outline/components/outline-tree.tsx`, `outline-row.tsx`, `login-page.tsx`, the SaveBar, `document-page.tsx`, `document-inspector.tsx`, `plot-minimap.tsx`, their tests, `eslint-suppressions.json`
**Scope:** L

### Task 6: Move an outline row to a folder without dragging

Move up / move down only reorders a row among its siblings, so moving one into or out of a folder still needs a drag or the keyboard (WCAG 2.5.7).

**Acceptance criteria:**
- [x] Tests first: choosing a destination in the row menu persists the row's new parent.
- [x] The row menu has a "Move to…" submenu listing the folders and the top level, without the row's current parent, the row itself or anything inside it.
- [x] The move is announced, focus returns to the row, and the destination unfolds if it was folded.
- [x] Every submenu stays on screen at 320 px wide (WCAG 1.4.10), through a shared `SubmenuContent`.

**Verification:**
- [x] `pnpm test:web outline`, `pnpm test:storybook outline row-menu`
- [x] `pnpm test:e2e reorder`, `pnpm test:e2e a11y`, `pnpm lint`

**Files:** `apps/web/src/features/outline/components/row-menu.tsx`, `outline-row.tsx`, `outline-tree.tsx`, `outline-tree.utils.ts`, their tests and stories, `apps/web/src/locales/en-GB.json`, `e2e/tests/reorder.spec.ts`
**Scope:** M

### Task 7: Remove the ratchet

**Acceptance criteria:**
- [x] Every baseline is empty before starting; anything left is fixed or moved to the rule's exceptions (ask first).
- [x] `eslint-suppressions.json` deleted; `KNOWN_VIOLATIONS` removed and the e2e helper expects no violations; `lighthouserc.cjs` asserts `categories:accessibility` `minScore: 1`, plus each audit that score gives no weight.
- [x] The rule's section 6 lists only permanent exceptions; CLAUDE.md drops the `--prune-suppressions` command.
- [x] The spec's success criteria are ticked, and its status line records the PR.

**Verification:**
- [x] `pnpm lint`, `pnpm test:storybook`, `pnpm test:e2e a11y`, `pnpm test:lighthouse`, and both CI jobs green.

**Files:** `eslint-suppressions.json`, `e2e/tests/a11y.spec.ts`, `lighthouserc.cjs`, `.claude/rules/accessibility.md`, `CLAUDE.md`
**Scope:** S
