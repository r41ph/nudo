# Tasks: Internationalisation

> Plan: `docs/specs/internationalisation.plan.md` · Spec: `docs/specs/internationalisation.md`
> Look up `i18next` and `react-i18next` in context7 for the installed version before writing code.

Rules for every strings task (4–7):

- Whole sentences with placeholders, plurals through `count`, no joined parts.
- Constants hold keys; text is looked up at render.
- Include toasts, `aria-*` text, `sr-only` text, placeholders and tooltips.
- English text stays the same, and so do the tests that assert it.

## PR 1: Move the strings

### Task 1: Foundation

**Acceptance criteria:**
- [x] `i18next` and `react-i18next` are in `apps/web` and `packages/ui` at the same versions.
- [x] `shared/lib/i18n.ts` starts synchronously with `en-GB.json` bundled, `en-GB` as fallback and HTML escaping off (React escapes).
- [x] A wrong key fails `pnpm typecheck` in `apps/web` and in `packages/ui` source.
- [x] A missing placeholder value fails any web test that renders the string. TypeScript can't check it, because it reads JSON strings as plain `string`.
- [x] `main.tsx`, the Vitest setup and the Storybook preview load it. The Vitest setup restores `en-GB` after each test.
- [x] `i18next` and `react-i18next` are deduped in the Vite, Vitest and Storybook configs.
- [x] A test adds a throwaway language at runtime, renders a `packages/ui` component (the dialog's "Close" text) and sees the translation change.
- [x] `<html lang>` in `index.html` is `en-GB`.

**Verification:**
- [x] `pnpm test:web i18n`, `pnpm typecheck`
- [x] `pnpm test:storybook project-title-dialog`
- [x] `pnpm audit --prod --audit-level=high`

**Files:** `apps/web/package.json`, `packages/ui/package.json`, `apps/web/src/shared/lib/i18n.ts` and its types file, `apps/web/src/locales/en-GB.json`, `apps/web/src/app/main.tsx`, `apps/web/src/test/setup.ts`, `apps/web/vite.config.ts`, `apps/web/vitest.config.ts`, `packages/ui/.storybook/main.js`, `packages/ui/.storybook/preview.js`, `packages/ui/src/components/ui/dialog.tsx`, `apps/web/index.html`
**Scope:** M

### Task 2: API error codes

**Acceptance criteria:**
- [x] Tests first: each code in the spec's table is asserted with its status (`unsupported_locale` comes in Task 11).
- [x] The API returns only codes in `error`. The codes are constants in `apps/api/src/constants/`.
- [x] The login page shows a message for each code the user can act on, and the generic one for any other code or a body that isn't JSON.
- [x] When the API can't be reached, it shows the network message. A regression test failed before the fix.
- [x] All text on the login page comes from `en-GB.json`.

**Verification:**
- [x] `pnpm test:api middleware`, `pnpm test:api:int security auth`
- [x] `pnpm test:web login auth`

**Files:** `apps/api/src/app.ts`, `apps/api/src/auth/routes.ts`, `apps/api/src/auth/middleware.ts`, a new constants file, their tests, `apps/web/src/features/auth/api/auth.api.ts`, `auth.types.ts`, `login-page.tsx`
**Scope:** M

### Task 3: Dates and numbers

**Acceptance criteria:**
- [x] Unit tests first, covering: an `en-US` browser with `en-GB` keeps US dates; an `es-MX` browser with `es-ES` uses Mexican formats; a `fr` browser with `en-GB` uses British ones, and so does a bare `en`, which names no region; `1234` and `12345` in `es-ES`.
- [x] Helpers for number, time, date-time and short relative time, all on `Intl`.
- [x] They replace the `toLocale*String()` calls in `word-count-strip`, `outline-row`, `save-bar` and `document-inspector`.
- [x] Comment and suggestion dates keep their cut-offs (60 minutes, 24 hours, 2 days) and use the helpers, which replace `formatCommentDate`.
- [x] `date-fns` is removed from `packages/ui`.

**Verification:**
- [x] `pnpm test:web format word-count outline-row save-bar document-inspector`

**Files:** new `packages/ui/src/lib/format.ts` and `packages/ui/src/hooks/use-formatters.ts` (used by both packages), a test in `apps/web`, the four components, `comment.tsx`, `block-suggestion.tsx`, `packages/ui/package.json`
**Scope:** M

### Task 4: Strings — shell, projects, home

**Acceptance criteria:**
- [x] No hard-coded text in `app/`, `layouts/`, `shared/`, `features/sidebar`, `features/project` or `features/home`.
- [x] `home-page.tsx` shows a translated message instead of the raw client error, with a test.
- [x] The document count in the delete-project dialog uses plurals.
- [x] The notification region's label is translated.

**Verification:**
- [x] `pnpm test:web shared sidebar project home app`
- [x] `pnpm test:storybook project sidebar view-switcher save-bar`

**Files:** the components in those folders, `status-menu.tsx`, `sidebar.constants.ts`, `en-GB.json`
**Scope:** M

### Task 5: Strings — outline, document, toolbar

**Acceptance criteria:**
- [x] No hard-coded text in `features/outline`, `features/document` or `features/toolbar`.
- [x] `document-page.tsx` shows a translated message instead of the raw client error, with a test.
- [x] The descendant count in the delete dialog uses plurals.
- [x] Default titles for new documents, folders and separators come from `en-GB.json`.

**Verification:**
- [x] `pnpm test:web outline document toolbar`
- [x] `pnpm test:storybook outline row-menu add-node document details-save word-count`

**Files:** the components and hooks in those folders, `en-GB.json`
**Scope:** M

### Task 6: Strings — plot

**Acceptance criteria:**
- [x] No hard-coded text in `features/plot`, including `plot.constants.ts`.
- [x] Drag announcements are whole sentences, with separate keys for cards, plotlines and beats. `plotAnnouncements` and `orderAnnouncements` take `t`.
- [x] `countLabel(count, noun)` is gone, replaced by plural keys.
- [x] "Show all plotlines" and "Show all beats" are two keys, with no `toLowerCase()`.

**Verification:**
- [x] `pnpm test:web plot`
- [x] `pnpm test:storybook plot`

**Files:** `plot-dnd.ts`, `plot.utils.ts`, `plot.constants.ts`, the plot components and hooks, `en-GB.json`
**Scope:** M

### Task 7: Strings — packages/ui

**Acceptance criteria:**
- [x] No hard-coded text in `packages/ui/src/components/editor` or `packages/ui/src/components/ui`, including the comment `alert()` text and the names in `block-suggestion.tsx`.
- [x] Toolbar tooltips keep their shortcuts, passed as a placeholder.
- [x] The "do not modify" lines are removed from `CLAUDE.md` and `README.md`. Linting the folder stays in card 215.

**Verification:**
- [x] `pnpm typecheck`, `pnpm test:web toolbar i18n`
- [x] `pnpm test:storybook main-editor`

**Files:** `plate-editor.tsx`, `font-color-toolbar-button.tsx`, `comment.tsx`, `block-suggestion.tsx`, `sidebar.tsx`, `sheet.tsx`, `turn-into-toolbar-button.tsx`, `align-toolbar-button.tsx`, `comment-toolbar-button.tsx`, `suggestion-toolbar-button.tsx`, `CLAUDE.md`, `README.md`, `en-GB.json`
**Scope:** M

### Task 8: Lint rule and finish PR 1

**Acceptance criteria:**
- [x] `i18next/no-literal-string` is an error for `apps/web/src` outside tests, covering JSX text, template strings, and `aria-label`, `title`, `placeholder` and `alt`.
- [x] Shown to work: a literal added in each of those places fails `pnpm lint`. The brand name `nudo` is the only allowed word.
- [x] Nothing is added to `eslint-suppressions.json`.
- [x] `.claude/rules/frontend.md` has a short section on strings: where they live, whole sentences, plurals, keys in constants. Check the official Claude Code docs before editing it.
- [x] `/security-review` run, with findings fixed or recorded in the PR.
- [x] The spec's status line links the PR.

**Verification:**
- [x] `pnpm lint`, full `pnpm test:web`, `pnpm test:storybook`
- [x] `pnpm test:e2e` (in two runs: the full suite needs more sign-ups than the rate limit allows), `pnpm test:lighthouse`

**Files:** `package.json`, `eslint.config.mts`, `.claude/rules/frontend.md`, the spec
**Scope:** S

## PR 2: Add Spanish

### Task 9: Spanish file

**Acceptance criteria:**
- [ ] The language files test comes first and fails for a missing key, an extra key, a different placeholder and an empty value.
- [ ] `es-ES.json` is complete, uses "tú" and follows the spec's terms.
- [ ] Storybook has a toolbar control to view any story in Spanish. The axe run stays in English.
- [ ] **The user reviews the Spanish text before the PR is opened.**

**Verification:**
- [ ] `pnpm test:web locales`

**Files:** `apps/web/src/locales/es-ES.json`, a test beside it, `shared/lib/i18n.ts`, `packages/ui/.storybook/preview.js`
**Scope:** M

### Task 10: `users.locale` and `set_locale`

**Acceptance criteria:**
- [ ] Integration tests first: `set_locale` sets a value, clears it with null, rejects a malformed one, and fails when nobody is signed in.
- [ ] RLS tests: user B can't read or change user A's `locale`. They fail with the policy disabled.
- [ ] Migration adds the nullable column, the format `CHECK` and the function, which runs with the caller's rights.
- [ ] `/auth/login` and `/auth/register` return `user.locale`.

**Verification:**
- [ ] `pnpm db:migrate` and `pnpm test:db:setup` run cleanly
- [ ] `pnpm test:api:int locale auth`

**Files:** `apps/api/src/db/migrations/029_user-locale.ts`, `apps/api/src/auth/routes.ts`, a new integration test
**Scope:** S

### Task 11: Starter content

**Acceptance criteria:**
- [ ] Integration tests first: `/auth/register` with `es-ES` creates Spanish content and leaves `users.locale` null; without `locale` it creates English content; with an unsupported or non-string value it returns `400 unsupported_locale` and creates no user.
- [ ] `starter-content.ts` replaces `welcome-document.ts`, with project title, chapter title and welcome document per language, and word counts taken from the text.
- [ ] `create_project` and `start_plot` take the names as required arguments. `start_plot` rejects an empty list of beats. Both keep their ownership checks, and their RLS tests still pass.
- [ ] The web app sends the names from the language files, and the page's language when registering.
- [ ] Spanish beats are Planteamiento, Nudo, Desenlace.

**Verification:**
- [ ] `pnpm test:api:int auth projects plot`
- [ ] `pnpm test:web auth project plot-page use-plot-mutations`

**Files:** `apps/api/src/constants/starter-content.ts`, `apps/api/src/auth/routes.ts`, `apps/api/src/db/migrations/030_starter-content-names.ts`, their tests, `auth.api.ts`, `project.api.ts`, `plot.api.ts`, their hooks, `apps/web/src/test/mocks/handlers.ts`
**Scope:** M

### Task 12: Language selection

**Acceptance criteria:**
- [ ] Unit tests first for the picking function: saved choice; saved but unsupported; exact browser match; `es-MX` → `es-ES`; second browser language used when the first isn't supported; nothing matches → `en-GB`.
- [ ] The first render is already in the right language, with no effect needed.
- [ ] `AuthUser` has `locale`. A user stored before this change counts as "follow the browser".
- [ ] Signing in applies the account's choice. Signing out goes back to the browser's language.
- [ ] The app shell reads `locale` on start and applies a different value. If the read fails, the stored one stays.
- [ ] `<html lang>` follows every change.

**Verification:**
- [ ] `pnpm test:web language locale use-auth use-logout app`

**Files:** `apps/web/src/shared/lib/i18n.ts`, a new picking function and its test, `apps/web/src/shared/lib/auth.ts`, `apps/web/src/features/language/` (read and apply), `app.tsx`, `handlers.ts`, `fixtures.ts`
**Scope:** M

### Task 13: Language menu

**Acceptance criteria:**
- [ ] Tests first: choosing Español changes the interface at once and saves `es-ES`; Browser default saves null; a failed save restores the last saved language and shows a toast.
- [ ] A slow read on app start doesn't undo a pick, and two quick picks end on the second. Both tested.
- [ ] Changing language keeps the editor's unsaved text and doesn't remount it. Tested.
- [ ] **Language ▸** sits next to **Projects ▸** with a languages icon and radio items. Each language is written in itself with its own `lang`.
- [ ] A story covers the open submenu in English and in Spanish.

**Verification:**
- [ ] `pnpm test:web language sidebar-footer-actions document-page`
- [ ] `pnpm test:storybook sidebar-footer-actions language`

**Files:** `apps/web/src/features/language/`, `sidebar-footer-actions.tsx`, `packages/ui/src/components/icon/icon.tsx`, a new story, the language files
**Scope:** M

### Task 14: E2E, checks and finish PR 2

**Acceptance criteria:**
- [ ] One e2e journey in an `es-ES` browser: register, see Spanish starter content, type, switch to English without losing the text, reload, still English.
- [ ] `a11y.spec.ts` scans the open Language submenu.
- [ ] By hand, every screen, dialog and menu in Spanish, at 1280 px and at mobile width: nothing cut off, no English left. Drag announcements checked with a screen reader or the live region's text.
- [ ] `.claude/rules/frontend.md` lists the steps to add a language.
- [ ] `/security-review` run, with findings fixed or recorded in the PR.
- [ ] The spec's success criteria are ticked and its status line links the PR.

**Verification:**
- [ ] `pnpm test:e2e`, `pnpm test:lighthouse`, `pnpm lint`
- [ ] Full `pnpm test:web`, `pnpm test:api:int`, `pnpm test:storybook`

**Files:** `e2e/tests/register.spec.ts` or a new spec, `e2e/tests/a11y.spec.ts`, `.claude/rules/frontend.md`, the spec
**Scope:** M
