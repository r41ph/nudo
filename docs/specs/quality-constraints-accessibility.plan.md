# Implementation Plan: Accessibility Constraints

> Spec: `docs/specs/quality-constraints-accessibility.md` (Draft: its open
> questions must be settled before PR 1 starts)
> Map: `docs/specs/quality-constraints.md` (module `accessibility-constraints`)
> Tasks: `docs/specs/quality-constraints-accessibility.tasks.md`

## Overview

Two PRs, in order:

1. **Remediation** (`fix/accessibility-baseline` at `../accessibility-baseline`):
   clear every finding below so the gates can land green. UI fixes only,
   with no committed tooling, gate, rule or CI change.
2. **Accessibility constraints** (new branch from `main` after PR 1
   merges): the rule, the gates and the CI jobs from the spec's Scope.

The end goal is PR 2's rule plus gates: an agent finishing UI work runs
them, and CI stops what it misses. PR 1 exists only so those gates don't
start red.

## Architecture decisions

- **PR 1 measures with local, uncommitted tooling.** The three dev
  dependencies and their configs land in PR 2 with the gates, so each
  tool arrives together with the check that uses it. In PR 1 they are
  installed in the worktree, run, and discarded before committing.
- **Fix the component, never the check.** No story-level
  `a11y.config.rules`, no axe `exclude`, no `eslint-disable` to get green.
  A finding that can't be fixed in PR 1 becomes an accepted risk in the
  rule's exceptions section, with a reason and a follow-up.
- **Colour fixes happen at the token level** (CSS variables in
  `packages/ui`), never per component, and keep the hue. Each change is
  listed in the PR with old/new values and ratios.
- **shadcn files stay untouched** (`packages/ui/src/components/ui/`). If a
  violation comes from one, fix it at the call site (props, wrapper
  element) or record it as an exception.
- **One tag set everywhere:** `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`,
  `wcag22aa`. Lighthouse runs its own audit list; its score is the gate.

## Risks

| Risk                                                                         | Mitigation                                                                                                      |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Token shade changes shift the look more than expected                        | Nearest passing shade only; check both themes in Storybook; ask before going further than that.                |
| Plot grid role fixes break its keyboard navigation or dnd-kit sorting        | Run `pnpm test:web plot`; manual keyboard check of the plot board.                                              |
| Radix `aria-hidden-focus` comes from portalled content we don't control       | Reproduce in one story first; if it's Radix itself, record an exception instead of patching shadcn files.      |
| Keyboard reorder in the outline doesn't fit the current headless-tree setup  | Spec open question 1 decides up front: build it, or record an accepted risk with a follow-up spec.             |
| Vitest browser provider wants a newer Chromium than the arm64 cache has      | Settle it in PR 1's measure task and write the fix into CLAUDE.md in PR 2.                                      |
| CI workflow changes can't be merged through the GitHub API (no `workflow` scope) | Merge PR 2 in the GitHub UI.                                                                               |

## Verification checkpoints

- After PR 1's measure task: this baseline is complete (jsx-a11y and
  page-level axe counts added), and the task list is adjusted to it.
- After each PR 1 fix task: the related stories pass with
  `a11y.test: 'error'` locally, and the affected web tests pass.
- End of PR 1: every check in the baseline passes locally, `pnpm lint` and
  `pnpm test:web` pass, and the local tooling is gone from the diff.
- End of PR 2: each CI gate has gone red on a deliberate violation and
  green on its revert, and every success criterion in the spec is ticked.

## Baseline (measured 2026-12-08)

These are the findings the prerequisite remediation PR has to clear. Re-measure
before starting: the list goes stale as the UI changes.

### Storybook axe

With `parameters.a11y.test: 'error'`, 68 of 163 stories fail (17 of 31
files). By axe rule, counting the first failure in each story (one story
can have several):

- `aria-required-parent` (13): the plot grid's `role="rowheader"` cells
  have no `role="row"` parent (`plot-plotline-label`, `plot-page`).
- `color-contrast` (8): status green `#6f9c82` on `#fdfcfa` (3.03:1), accent
  `#c0562f` on `#fdfcfa` (4.43:1) and on `#f7ebe6` (3.89:1), muted text in
  the dark theme (3.21:1), faint text on tinted surfaces (2.61:1).
- `aria-hidden-focus` (5): focusable content left inside Radix's
  `aria-hidden` siblings while a menu or dialog is open.
- `aria-valid-attr-value` (2), `label-content-name-mismatch` (1, the status
  dropdown's `aria-label="Set status"` hides its visible text),
  `aria-prohibited-attr` (1).
- `main-editor.stories.tsx` fails to import in the Vitest browser run; it
  has to be fixed or explained before the gate can go green.

### Lighthouse

One manual run: Lighthouse 13.7, accessibility category only, desktop,
local dev server, a freshly registered user. The project page redirects to
the last open document, so it scored the same as the document page.
`/register` renders the same `LoginPage` as `/login`, so the planned
`minScore: 1` gate fails on both today.

| Page          | Score | Failing audits                                                                |
| ------------- | ----- | ----------------------------------------------------------------------------- |
| `/login`      | 98    | `landmark-one-main`                                                           |
| Document page | 90    | `aria-input-field-name`, `label-content-name-mismatch`, `list`, `target-size` |
| Plot page     | 98    | `label-content-name-mismatch`, `landmark-one-main`                            |

- `aria-input-field-name`: the Plate editor's `contenteditable`
  (`role="textbox"`) has no accessible name.
- `label-content-name-mismatch`: the sidebar account menu trigger has
  `aria-label="Account: <email>"`, which doesn't contain its visible text.
  It fails on every logged-in page.
- `landmark-one-main`: `/login` and the plot page have no `<main>`. The
  document page has one.
- `list`: the sidebar's `SidebarMenu` `<ul>` has a child that isn't an
  `<li>` (missing `SidebarMenuItem`).
- `target-size`: the outline tree's "Collapse" button is `w-3.5` with
  negative margin, under the 24×24 px minimum.

Open menus and dialogs weren't covered.

### Not measured yet

jsx-a11y `recommended` and page-level axe in e2e. Measure them once the
tools are installed, before fixing anything.
