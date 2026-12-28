---
description: Accessibility constraints — WCAG 2.2 AA, always/ask/never boundaries, gates, baseline
paths:
  - 'apps/web/src/**'
  - 'packages/ui/src/**'
  - 'packages/ui/stories/**'
---

## Target and coverage

UI meets **WCAG 2.2 AA**. The gates (jsx-a11y, axe, Lighthouse) catch roughly
a third of failures. The rest is on you: keyboard flow, focus order, meaning
that doesn't depend on colour, and sensible screen-reader output.

## Always

- Use `@ui/components/ui/*` (Radix) for dialogs, menus, popovers and tooltips,
  not hand-rolled widgets.
- Give every control an accessible name that contains its visible text.
  - Bad: `<Button aria-label="Set status">Drafting</Button>`
  - Good: `<Button aria-label="Status: Drafting">Drafting</Button>`
- Make everything operable by keyboard, with a visible focus indicator.
- Give every drag interaction a keyboard path and a single-pointer alternative.
- Announce async status (saving, errors) through a live region, as
  `DetailsSaveStatus` does.
- Take colours from design tokens only.
- Respect `prefers-reduced-motion` for any animation beyond a short opacity or
  colour transition.
- Make interactive targets at least 24×24 px.
- When you fix a baselined violation, remove its entry in the same change.

## Ask first

- Adding or changing a colour token.
- Building a custom composite widget (`grid`, `tree`, `listbox`) instead of
  using Radix.
- Excluding an element or rule from axe in a story or the e2e scan.
- Changing Radix modal behaviour (`modal={false}`, focus traps).

## Never

- Positive `tabindex`.
- `onClick` on a `div` or `span` without a role and key handler. Use `Button`
  from `@ui/components/ui/button`; it brings the role, focus and Enter/Space
  handling.
- Removing the focus outline without a replacement.
- `aria-hidden` on focusable content.
- Information conveyed by colour alone.
- Raw hex or Tailwind palette colours (`text-gray-500`) in components.
- `a11y: { test: 'off' }` or `'todo'`, `eslint-disable jsx-a11y/*`, or an axe
  `disableRules`, without a reason under Exceptions below.
- Lowering a Lighthouse assertion or dropping axe tags to get green.
- **Adding an entry to the baseline.** It only shrinks; new code meets the bar.

## Before calling UI work done

Run the gates locally instead of leaving them to CI:

```bash
pnpm lint
pnpm test:storybook <partial-filename>       # the stories you changed
pnpm test:e2e a11y                           # a page, route or dialog changed
pnpm --filter @nudo/web build && pnpm test:lighthouse   # /login or /register changed
```

A new page, route or modal dialog also gets its own test in
`e2e/tests/a11y.spec.ts`.

Then check by hand: tab through the changed UI with the keyboard only, view it
at 200% zoom and at 320 px wide, and spot-check names and roles in the
browser's accessibility tree.

Stories that pick a menu item use `pickMenuItem` from
`packages/ui/stories/helpers/menu.ts`. Storybook pauses CSS animations in test
runs, so a closing Radix menu never unmounts and axe scans the wrong state.

## Exceptions and baseline

Accepted exceptions, each with its reason and follow-up:

- **axe `aria-hidden-focus`, only in stories that leave a Radix dropdown menu
  open** (`openMenuException` in `packages/ui/stories/helpers/menu.ts`) **and in
  the e2e scan of the Language submenu** (`SKIPPED_RULES` in
  `e2e/tests/a11y.spec.ts`). Radix
  marks the rest of the page `aria-hidden` while its buttons stay focusable, but
  it traps focus inside the menu, so users can't reach them. axe allows this for
  dialogs and doesn't recognise menus. The rule skips everything Radix hid, so the
  same component also needs a story with the menu closed. Follow-up: retry without it when Radix or axe-core is upgraded.
- **axe `color-contrast`, only on the faded item left behind during a drag**
  (`dragGhostException` in `packages/ui/stories/helpers/drag.ts`). The ghost is a
  temporary placeholder, and the drag overlay shows the same text at full
  contrast. Passing AA would take over 90% opacity, which no longer reads as
  faded. The rule skips only the ghost. Follow-up: drop it if the ghost is
  redesigned without text.

The baseline lists the violations that existed when the gates landed. It is
temporary: `docs/specs/accessibility-remediation.md` empties and deletes it.
Don't fix baselined violations on the side of unrelated work.

| Gate       | Baseline                                       | A fixed entry left in the list                                           |
| ---------- | ---------------------------------------------- | ------------------------------------------------------------------------ |
| jsx-a11y   | `eslint-suppressions.json`                     | Fails lint and pre-commit; run `pnpm exec eslint . --prune-suppressions` |
| E2E axe    | `KNOWN_VIOLATIONS` in `e2e/tests/a11y.spec.ts` | Fails the test                                                           |
| Lighthouse | `KNOWN_VIOLATIONS` in `lighthouserc.cjs`       | Not detected: re-run with the entry removed                              |
