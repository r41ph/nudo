# Spec: Accessibility Constraints

> Status: Draft (2026-12-08)
> Module: `accessibility-constraints` (see `docs/specs/quality-constraints.md`)

## Objective

Agents working in nudo should build UI that meets **WCAG 2.2 AA** by default,
and automation should stop them when they don't. Today nothing does:
Storybook's a11y addon is installed but set to `todo`, no lint rule checks
JSX for accessibility, and no CI job looks at a rendered page.

This module delivers three things, like `security-constraints`:

1. **A rule** (`.claude/rules/accessibility.md`) that agents load whenever
   they touch web UI. It states the target, what automation covers and what
   it can't, and the always/ask/never boundaries.
2. **Gates** that fail lint or CI when the bar is lowered: jsx-a11y lint,
   axe on every Storybook story, axe on the logged-in pages in e2e, and
   Lighthouse CI on the public pages.
3. **The remediation those gates need in order to pass.** That lands first,
   in its own PR (see Scope → Prerequisite).

Success means an agent that reads only the rule and the DoD produces UI that
passes an accessibility review, and CI rejects a change that brings in a
detectable violation.

## Current state (baseline, 2026-12-08)

| Area                  | Today                                                                                     | Gap                                                            |
| --------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Lint                  | `eslint-plugin-react` + hooks only                                                        | No jsx-a11y; `<div onClick>` etc. go unnoticed                 |
| Storybook axe         | `@storybook/addon-a11y` installed, `parameters.a11y.test: 'todo'`                         | Violations only show in the UI; never fail                     |
| Storybook in CI       | Vitest `storybook` project exists in `packages/ui`, but `packages/ui` has no `test` script | Stories never run in CI                                        |
| Story violations      | With `test: 'error'`: **68 of 163 stories fail** (17 of 31 files)                         | Contrast tokens, plot grid roles, Radix focus, ARIA misuse     |
| E2E                   | Playwright suite in `e2e/` (login fixture, api + web servers on `nudo_test`)              | Not in CI; no axe checks                                       |
| Rendered pages        | No Lighthouse or page-level axe; a manual Lighthouse run scored `/login` 98, document 90, plot 98 | Below 100 on every page                                  |
| Drag and drop         | Plot board and plot sidebar have a dnd-kit `KeyboardSensor`                               | Outline reorder is drag-only (WCAG 2.1.1, 2.5.7)               |
| Reduced motion        | 7 `motion-reduce` / `prefers-reduced-motion` uses                                         | No rule says when it's required                                |
| Rules                 | `frontend.md` / `testing.md` say nothing about accessibility                              | No written bar                                                 |

The finding-by-finding baseline lives in the plan
(`quality-constraints-accessibility.plan.md`), since remediation clears it.

## Scope

**In scope**

- `.claude/rules/accessibility.md` (new), and a link to it from
  `.claude/rules/frontend.md`.
- Accessibility rows in the required-tests matrix and an item in the DoD
  in `testing.md`.
- **Lint:** `eslint-plugin-jsx-a11y` `flatConfigs.recommended`, as errors,
  for `apps/web/**` and `packages/ui/src/**`. `packages/ui/src/components/ui/`
  stays excluded (shadcn-managed, already ignored by ESLint).
- **Storybook axe gate:** `parameters.a11y.test: 'error'` in
  `packages/ui/.storybook/preview.js`, with the axe run limited to the WCAG
  2.2 AA tags (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`).
  `packages/ui` gets a `test` script (`vitest run --project storybook`) and
  the root a `test:storybook` script.
- **E2E axe gate:** `@axe-core/playwright` and one new spec,
  `e2e/tests/a11y.spec.ts`. It scans with the same tags as Storybook: the
  project page (outline view), a document page, the plot page, and each
  modal dialog open (project title, delete document, delete project, plot
  card editor). A violation fails the test.
- **Lighthouse CI** for `/login` and `/register`: `@lhci/cli` with a
  `lighthouserc.cjs` at the repo root. It collects against
  `vite preview` of the built web app (the SPA fallback serves the routes)
  and asserts `categories:accessibility` `minScore: 1` as an `error`.
  Results go to the local filesystem, never to `temporary-public-storage`.
  `performance-constraints` extends this file and job later.
- **CI:**
  - an `accessibility` job: Postgres service, `pnpm test:db:setup`, install
    the Playwright Chromium, then `pnpm test:storybook` and
    `pnpm test:e2e a11y`.
  - a `lighthouse` job: build the web app, then `pnpm test:lighthouse`.
- `CLAUDE.md`: the new commands, and the stale note that `pnpm test` fails
  because `packages/ui` has no test runner gets corrected.

**Prerequisite (separate PR, lands first)**

Remediation only. It installs the three tools locally, measures, and fixes
until all of these are green on `main`, without adding the gates or CI:

- every story under axe, `pnpm lint` with jsx-a11y `recommended`, the
  e2e axe scan, and Lighthouse on `/login` and `/register` at 100. The
  known findings are in the plan's baseline; whatever the tools report on
  first run is added to it.
- colour tokens: each failing token moves to the **nearest shade that
  passes AA** (4.5:1 for text, 3:1 for large text and UI parts), keeping
  its hue. Changed tokens are listed in the PR with old/new values and
  ratios, and checked in Storybook in both themes.
- outline reorder: if it can't be made keyboard-operable in this PR, it is
  recorded as an accepted risk instead (see Open questions)

**Out of scope (recorded as follow-up)**

- Running the full e2e suite in CI. This module runs only `a11y.spec.ts`.
- Manual audits with screen readers (NVDA, VoiceOver) as a gate. The rule
  asks for a smoke check on UI PRs; it isn't automated.
- WCAG AAA, or accessibility of the Plate editor's internals beyond what axe
  reports on the document page.
- Lighthouse on logged-in pages (they're covered by e2e axe).

## Rule content (`.claude/rules/accessibility.md`)

Frontmatter loads it for `apps/web/src/**`, `packages/ui/src/**` and
`packages/ui/stories/**`. Sections:

1. **Target and coverage.** WCAG 2.2 AA. Automation (jsx-a11y, axe,
   Lighthouse) catches roughly a third of failures. The rest is on the
   author: keyboard flow, focus order, meaning that doesn't depend on
   colour, and sensible screen-reader output.
2. **Always:** use `@ui/components/ui/*` (Radix) for dialogs, menus,
   popovers and tooltips instead of hand-rolled widgets. Give every control
   an accessible name that contains its visible text. Make everything
   operable by keyboard with a visible focus indicator. Give every drag
   interaction a keyboard path and a single-pointer alternative. Announce
   async status (saving, errors) through a live region; SaveBar already
   does. Take colours from design tokens only. Respect
   `prefers-reduced-motion` for any animation beyond a short opacity or
   colour transition. Interactive targets are at least 24×24 px.
3. **Ask first:** adding or changing a colour token; building a custom
   composite widget (`grid`, `tree`, `listbox`) instead of using Radix;
   excluding an element or rule from axe in a story or the e2e scan;
   changing Radix modal behaviour (`modal={false}`, focus traps).
4. **Never:** positive `tabindex`; `onClick` on a non-interactive element
   without a role and key handler; removing the focus outline without a
   replacement; `aria-hidden` on focusable content; information conveyed
   by colour alone; raw hex or Tailwind palette colours in components;
   `a11y: { test: 'off' }`, `eslint-disable jsx-a11y/*` or an axe
   `disableRules` without a reason in the rule's exceptions list; lowering
   the Lighthouse `minScore` or dropping tags to get green.
5. **Before calling UI work done.** Run the gates locally instead of
   leaving them to CI: `pnpm lint`, `pnpm test:storybook` filtered to the
   changed stories, and `pnpm test:e2e a11y` when a page, route or dialog
   changed. Then check by hand: tab through the changed UI with the
   keyboard only, check it at 200% zoom and at 320 px wide, and spot-check
   names and roles in the browser's accessibility tree.
6. **Exceptions and accepted risks.** Each known exclusion with its reason
   and follow-up. Agents must not "fix" these on the side.

## Commands

```bash
pnpm lint                                  # includes jsx-a11y
pnpm test:storybook                        # every story under axe (Vitest browser mode)
pnpm docker:up && pnpm test:db:setup && pnpm test:e2e a11y   # logged-in pages under axe
pnpm --filter @nudo/web build && pnpm test:lighthouse        # /login and /register, score must be 100
```

Local gotcha to settle during implementation: the Vitest browser provider
asks for a newer `chromium_headless_shell` build than the one cached on
the dev machine (linux-arm64). The fix (`playwright install` or a pinned
executable path) goes in CLAUDE.md, not in a workaround in the config.

## Project structure

```
.claude/rules/accessibility.md                → new rule
.claude/rules/frontend.md                     → links to accessibility.md
.claude/rules/testing.md                      → matrix rows + DoD item
eslint.config.mts                             → jsx-a11y block
packages/ui/.storybook/preview.js             → a11y.test 'error' + WCAG tags
packages/ui/package.json                      → `test` script
e2e/tests/a11y.spec.ts                        → axe on logged-in pages and dialogs
e2e/package.json                              → @axe-core/playwright
lighthouserc.cjs                              → collect /login, /register; assert accessibility = 1
package.json                                  → test:storybook, test:lighthouse; jsx-a11y, @lhci/cli
.github/workflows/ci.yml                      → `accessibility` and `lighthouse` jobs
CLAUDE.md                                     → commands; drop the stale `pnpm test` note
```

## Code style

Matches `security.md`: short sections, imperative bullets, bad/good examples
only where the rule is easy to misread.

```md
---
description: Accessibility constraints — WCAG 2.2 AA, boundaries, gates
paths:
  - 'apps/web/src/**'
  - 'packages/ui/src/**'
  - 'packages/ui/stories/**'
---

## Never

- `onClick` on a `div` or `span`. Use `Button` from `@ui/components/ui/button`;
  it brings the role, focus and Enter/Space handling.
```

The e2e scan uses one shared helper, so every page is checked with the same
tags:

```ts
const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(WCAG_22_AA)
    .analyze();
  expect(violations).toEqual([]);
}
```

## Testing strategy

- **Storybook (Vitest browser mode):** every story is an axe test. The
  matrix row "New/changed UI component" already requires a story, so new
  UI is covered without extra work. A story that has to render a known
  exception sets `parameters.a11y.config.rules` for that one rule and lists
  it in the rule's exceptions section.
- **E2E (`a11y.spec.ts`):** reuses the existing `auth.setup.ts` login and
  `nudo_test` database. One test per page/dialog, so a failure names the
  screen. Runs in CI on its own; the rest of the e2e suite doesn't.
- **Lighthouse CI:** `numberOfRuns: 1` (accessibility doesn't vary between
  runs the way performance does). The assertion is on the category score;
  a single failing audit drops it below 1.
- **Lint rules:** verified once by hand during implementation (a temporary
  `<div onClick>` fails `pnpm lint`). No committed fixture.
- **Each CI gate:** verified by going red on a deliberate violation pushed
  to the PR branch, then green once it's reverted. The revert is part of
  the PR history, not squashed away before review.
- Existing web, API and e2e tests must still pass unchanged.

## Boundaries

- **Always:** keep every gate green on `main` from the day it lands. Scan
  with the same WCAG 2.2 AA tags everywhere. Fix the component, not the
  test.
- **Ask first:** the three new dev dependencies (`eslint-plugin-jsx-a11y`,
  `@axe-core/playwright`, `@lhci/cli`). Any colour token change beyond the
  nearest passing shade. Moving a check from Storybook to e2e or back.
- **Never:** turn on a gate with `continue-on-error`. Use `a11y.test: 'todo'`
  or `'off'` globally. Upload Lighthouse reports to a public target.

## Success criteria

- [ ] `.claude/rules/accessibility.md` exists with the six sections above
      and loads for the configured paths; `frontend.md` links to it.
- [ ] `testing.md` matrix: the UI component row requires the story to pass
      axe, and a new row "New/changed page, route or dialog" requires an
      entry in `a11y.spec.ts`. The DoD has an accessibility item.
- [ ] `pnpm lint` fails on a `<div onClick>` in `apps/web` or
      `packages/ui/src`.
- [ ] `pnpm test:storybook` runs all stories with axe as errors and passes
      on `main`.
- [ ] `pnpm test:e2e a11y` scans the project, document and plot pages and
      the four dialogs, and passes.
- [ ] `pnpm test:lighthouse` scores 100 for accessibility on `/login` and
      `/register`.
- [ ] CI's `accessibility` and `lighthouse` jobs run on every PR and pass.
- [ ] CLAUDE.md lists the new commands and no longer says `pnpm test`
      fails for lack of a `packages/ui` runner.

## Open questions

1. **Outline reorder** is drag-only today. Option A: make it keyboard-
   operable in the prerequisite PR (headless-tree has a keyboard
   drag-and-drop feature) and add a menu action (move up/down) as the
   single-pointer alternative. Option B: record it as an accepted risk with
   a follow-up spec. Recommendation: A, if the keyboard feature works with
   the current tree setup; B otherwise.
2. **E2E in CI:** this spec runs only `a11y.spec.ts`. Running the whole
   suite would catch more, but it adds CI time and flakiness risk to this
   PR. Recommendation: keep it to `a11y.spec.ts` here and give the full
   suite its own follow-up.

## Resolved in review

- **Remediation:** separate prerequisite PR, like `security-constraints`.
- **Colour tokens:** nearest shade that passes AA, keeping hue; reviewed in
  Storybook.
- **Lighthouse scope:** public pages only; logged-in pages get axe in e2e.
- **Strictness:** Lighthouse accessibility score 100; jsx-a11y
  `recommended`.
