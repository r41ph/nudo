# Implementation Plan: Accessibility Constraints

> Spec: `docs/specs/quality-constraints-accessibility.md` (Draft)
> Map: `docs/specs/quality-constraints.md` (module `accessibility-constraints`)

Only the baseline is written so far. Overview, decisions, risks and
checkpoints come when planning starts.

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
