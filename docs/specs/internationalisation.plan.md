# Implementation Plan: Internationalisation

> Spec: `docs/specs/internationalisation.md` (Draft)
> Tasks: `docs/specs/internationalisation.tasks.md`

## Overview

Two PRs. The first moves every English string into `en-GB.json` without
changing what an English user sees, apart from error messages and comment
dates. The second adds `es-ES.json` and everything needed to choose it.

```
PR 1   1 Foundation ─┬─ 2 API error codes
                     ├─ 3 Dates and numbers
                     ├─ 4 Strings: shell, projects, home
                     ├─ 5 Strings: outline, document, toolbar
                     ├─ 6 Strings: plot
                     └─ 7 Strings: packages/ui
                            └─ 8 Lint rule, rules docs, finish PR 1

PR 2   9 es-ES.json
       10 users.locale and set_locale ─┐
       11 Starter content ─────────────┤
                                       └─ 12 Language selection
                                              └─ 13 Language menu
                                                     └─ 14 E2E, checks, finish PR 2
```

Tasks 2–7 are independent once Task 1 is in. Tasks 9–11 are independent of
each other. Nothing in PR 2 is reachable by a user until Task 12.

## Architecture decisions

- **One i18next instance, set up in `apps/web/src/shared/lib/i18n.ts`.**
  `main.tsx`, the Vitest setup and the Storybook preview all import that
  module, so tests and stories use the real strings. Existing tests keep
  asserting English text and act as the check that nothing changed in PR 1.
- **One copy of `react-i18next`.** `packages/ui` lists it as a dependency at
  the same version as the web app, and Vite, Vitest and Storybook dedupe it.
  The repo already has a duplicate-Jotai bug (card 130), so this has a test.
- **Pure functions take `t` as an argument** (`plot-dnd.ts`,
  `outline-tree.utils.ts`). Components and hooks use `useTranslation()`.
- **Constants hold keys.** For example, `STATUS_LABELS` becomes a map from
  status to key, still checked with `satisfies`.
- **The initial language is worked out before the first render**, from the
  stored user and the browser. An effect alone would paint English first.
- **The language feature lives in `apps/web/src/features/language/`:** the
  menu, the save, the read on app start and the effect that applies the result.
  The function that picks a language is in `shared/lib`, because `i18n.ts`
  needs it.
- **Two migrations in PR 2:** `029_user-locale` and `030_starter-content-names`
  (take the next free numbers if card 217 lands first).

## Risks

| Risk | Mitigation |
| --- | --- |
| Changing language remounts the editor and loses unsaved text, cursor or undo | Never key a component on the language. A web test and the e2e journey switch language with unsaved text |
| The read on app start returns after the user picks a language and undoes the pick | Picking cancels that request and writes the new value to its cache. Tested with a delayed response |
| Two quick picks are saved out of order | The saves run one at a time (TanStack Query mutation `scope`). A failed save goes back to the last saved language, not the last shown one |
| Strings outside JSX are missed, as lint doesn't see them | Each strings task ends with a search of its folders for toasts, `aria-*` text and constants. Task 14 checks every screen in Spanish |
| A mechanical move changes English text by accident | Tests that assert English text aren't edited in Tasks 4–7, unless they import a constant that became a key |
| The API and web app deploy separately, so new project and plot creation fail between the two when their functions change | Accepted: there are no users yet, and it lasts one deploy |
| E2E sign-ups share a limit of 10 per 15 minutes | One new sign-up at most. If the full run hits `429`, turn `register.spec.ts` into the Spanish journey instead of adding a test |
| Spanish text is cut off in fixed-width places (user menu, plot labels, toolbar) | By-hand pass in Task 14, at 1280 px and at mobile width |
| Lint reports things that aren't text (class names, icon names, punctuation) | Limit it to JSX text and the four attributes in the spec. Confirm against the installed version in Task 8 |

## Verification checkpoints

- **After Task 1:** one string moved end to end, in the app, a test and a
  story. Stop here if `packages/ui` doesn't share the instance.
- **After Task 8:** PR 1. The web suite passes with English assertions
  unchanged, `/security-review` is done, all gates are green.
- **After Task 11:** migrations reviewed, with RLS tests that fail when the
  policy is disabled.
- **After Task 14:** PR 2. Every success criterion in the spec is ticked.

The web suite runs in full at the end of each PR, because these changes touch
nearly every component. During a task, run only the tests for its files.
