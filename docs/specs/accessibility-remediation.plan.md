# Implementation Plan: Accessibility Remediation

> Spec: `docs/specs/accessibility-remediation.md` (Draft)
> Tasks: `docs/specs/accessibility-remediation.tasks.md`
> Starts after `accessibility-constraints` merges.

## Overview

Clear the baseline the constraint PR seeded, one group of violations per
PR, then remove the ratchet. Each PR shrinks the
baseline and leaves every gate green.

Order: app shell and editor (small, visible on every page) → ARIA misuse →
plot grid roles → colour tokens → outline keyboard reorder → outline "Move
to…" menu → ratchet removal.

## Architecture decisions

- **The seeded baseline is the source of truth.** The findings below are
  from 2026-12-08, before the tools were in the repo. When the constraint
  PR merges, re-read its baseline files and adjust the tasks to them.
- **Fix the component, never the check.** A finding that can't be fixed
  moves to the rule's exceptions list with a reason and a follow-up (ask
  first); it never stays in the baseline.
- **Colour fixes happen at the token level** (CSS variables in
  `packages/ui/src/tailwind.css`), keeping the hue.
- **shadcn files stay untouched** (`packages/ui/src/components/ui/`). A
  violation from one is fixed at the call site or recorded as an exception.

## Risks

| Risk                                                                           | Mitigation                                                                                                 |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| Token shade changes shift the look more than expected                          | Nearest passing shade only; check both themes in Storybook; ask before going further than that.           |
| Plot grid role fixes break its keyboard navigation or dnd-kit sorting          | Run `pnpm test:web plot`; manual keyboard check of the plot board.                                         |
| Radix `aria-hidden-focus` comes from portalled content we don't control        | Reproduce in one story first; if it's Radix itself, record an exception instead of patching shadcn files. |
| Keyboard reorder in the outline doesn't fit the current headless-tree setup    | Ask before falling back to an accepted exception with a follow-up spec.                                   |
| Storybook and Lighthouse don't flag a fixed entry left in the baseline         | Each task re-runs the gate with the entry removed; the final task checks nothing is left.                 |

## Verification checkpoints

- After each task: its baseline entries are gone, the gates that listed
  them pass, and the affected web tests pass.
- End: the spec's success criteria hold, with no baseline left in any gate.

## Baseline (measured 2026-12-08)

Measured before the gates existed. Superseded by the baseline the
constraint PR seeds; kept here for the planning detail.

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

### Lighthouse

One manual run: Lighthouse 13.7, accessibility category only, desktop,
local dev server, a freshly registered user. The project page redirects to
the last open document, so it scored the same as the document page.
`/register` renders the same `LoginPage` as `/login`.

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

jsx-a11y `recommended` and page-level axe in e2e: the constraint PR's
first run measures them.
