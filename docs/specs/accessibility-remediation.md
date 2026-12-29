# Spec: Accessibility Remediation

> Status: Implemented (Task 1: PR #82 — https://github.com/r41ph/nudo/pull/82;
> Task 2: PR #83 — https://github.com/r41ph/nudo/pull/83;
> Task 3: PR #84 — https://github.com/r41ph/nudo/pull/84;
> Task 4: PR #86 — https://github.com/r41ph/nudo/pull/86;
> Task 5, outline: PR #87 — https://github.com/r41ph/nudo/pull/87,
> with a fix in PR #88 — https://github.com/r41ph/nudo/pull/88;
> Task 5, remaining gaps: PR #89 — https://github.com/r41ph/nudo/pull/89;
> Task 6: PR #90 — https://github.com/r41ph/nudo/pull/90;
> Task 7: PR #92 — https://github.com/r41ph/nudo/pull/92)
> Depends on: `docs/specs/quality-constraints-accessibility.md` (merged first)

## Objective

Bring the existing UI up to the bar `accessibility-constraints` sets
(**WCAG 2.2 AA**), so its gates enforce with no exceptions. That spec lands
the gates with a known-violations baseline; this one empties the baseline
and deletes it.

The work is done under `.claude/rules/accessibility.md`, so it is also the
first real use of the rule. Gaps found in the rule along the way go into
this PR's description as proposed rule changes, not into the rule on the
side.

Success means every gate passes on `main` with no baseline: no
suppressions, no per-story rule overrides, an empty `KNOWN_VIOLATIONS`,
and Lighthouse asserting the accessibility score of 100.

## Current state

The baseline the constraint PR seeds is the list to clear. Its
finding-by-finding contents, by gate, are in
`docs/specs/accessibility-remediation.plan.md`. In summary (2026-12-08):

| Area           | Gap                                                                                    |
| -------------- | -------------------------------------------------------------------------------------- |
| Stories        | 68 of 163 fail axe: colour contrast, plot grid roles, Radix focus, ARIA misuse         |
| Rendered pages | Lighthouse `/login` 98, document page 90, plot page 98                                 |
| Drag and drop  | Outline reorder is drag-only (WCAG 2.1.1, 2.5.7); plot board and sidebar have keyboard |
| Lint, e2e axe  | Measured when the constraint PR seeds its baseline                                     |

## Scope

**In scope**

- Every baselined violation, fixed in the component or token that causes
  it, with its baseline entry removed in the same commit.
- **Colour tokens:** each failing token moves to the **nearest shade that
  passes AA** (4.5:1 for text, 3:1 for large text and UI parts), keeping
  its hue, in both themes. Changed tokens are listed in the PR with
  old/new values and ratios, and checked in Storybook light and dark.
- **Outline reorder without dragging:** the keyboard, through headless-tree's
  keyboard drag-and-drop, and the row menu as the single-pointer
  alternative: move up / move down among siblings, and "Move to…" for moving
  a row into or out of a folder.
- **Gaps found in Task 1 that no gate reports:** opening an outline row by
  keyboard, live regions for the login error and the SaveBar, and `<main>` on
  the document page's loading, error and not-found states.
- **Removing the ratchet** once empty: `eslint-suppressions.json` deleted,
  `KNOWN_VIOLATIONS` and its exact-match helper reduced to a plain "no
  violations" check, Lighthouse switched to asserting
  `categories:accessibility` `minScore: 1` (and, one by one, the audits that
  score gives no weight), and the baseline part of the rule's section 6
  removed.

**Out of scope**

- New checks, tags or pages beyond what the constraint spec gates.
- Visual redesign. Token shifts go no further than the nearest passing
  shade.
- Accessibility work the gates can't detect (screen-reader flow, focus
  order audits) beyond what a fix needs.

## Boundaries

- **Always:** fix the component, never the check. Re-run the gate that
  listed a violation before removing its entry. Fix at the token level for
  colour, never per component.
- **Ask first:** a token change beyond the nearest passing shade. Keeping
  a violation as a permanent exception instead of fixing it (it moves to
  the rule's exceptions list with a reason).
- **Never:** edit shadcn files (`packages/ui/src/components/ui/`); fix at
  the call site or ask. Add a baseline entry. Weaken a gate to finish.

## Testing strategy

- The constraint's gates are the tests: a fix is done when the entry is
  gone and its gate passes.
- Behaviour changes (outline keyboard reorder, plot grid roles) get web
  tests first, per `testing.md`, and the e2e `reorder` spec must still pass.
- Existing web and e2e tests pass unchanged, except queries that relied on
  a wrong role or name, which are updated with the fix.

## Success criteria

- [x] `eslint-suppressions.json` is gone and `pnpm lint` passes.
- [x] No story overrides `a11y.config.rules` beyond the rule's recorded
      exceptions, and `pnpm test:storybook`
      passes.
- [x] `KNOWN_VIOLATIONS` is gone; `pnpm test:e2e a11y` expects no
      violations and passes.
- [x] `lighthouserc.cjs` asserts `categories:accessibility` `minScore: 1`
      on `/login` and `/register`, plus each audit the score gives no weight,
      and `pnpm test:lighthouse` passes.
- [x] Outline rows can be reordered without dragging.
- [x] Outline rows can be moved into and out of folders from the row menu.
- [x] The rule's section 6 lists only permanent exceptions.

## Delivery

One PR per group of violations (tokens, plot grid, ARIA, app shell,
outline), each shrinking the baseline, so a token change is reviewed on its
own.
