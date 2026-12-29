# Spec: Internationalisation

> Status: In review — Spanish (PR #91 — https://github.com/r41ph/nudo/pull/91); moving the strings is merged (PR #85 — https://github.com/r41ph/nudo/pull/85)
> Branch: `feat/i18n-spanish`
> Source: Deck board 6, stack 23, card 128

## Objective

Let a writer use nudo in their own language. English and Spanish ship first,
and adding another language later must not need a migration or component
changes.

This covers the interface and the content nudo creates for the writer. It
never translates what the writer wrote.

### User flow

1. A visitor opens `/login` or `/register`. The page is in their browser's
   language if nudo supports it, otherwise in English. These pages have no
   language switcher.
2. They register. Their first project, "Chapter One" and the welcome document
   are created in the language the page was showing.
3. In the app, the user menu has **Language ▸** with three choices:
   **Browser default**, **English** and **Español**. Browser default is
   selected until they pick something else.
4. Picking a language changes the whole interface at once, without a reload.
   Unsaved text, the cursor and undo history are untouched.
5. The choice is saved to their account, so it applies on every device they
   sign in on.
6. Signing out returns the login page to the browser's language.

### Success criteria

- [x] Every string nudo shows or exposes to assistive technology comes from
      the language files, except those listed under "Out of scope".
- [x] A browser set to `es`, `es-ES` or `es-MX` gets Spanish. One set to a
      language nudo doesn't support gets the next supported language in its
      list, then English.
- [x] A saved choice wins over the browser, and is there after signing in on
      another device. **Browser default** clears it.
- [x] Switching language while a document has unsaved text loses nothing.
- [x] Reloading with a saved choice never shows the other language first.
- [x] `<html lang>` always matches the interface language.
- [x] Dates, times and numbers follow the interface language.
- [x] New accounts, projects and plots get starter content in the interface
      language. Changing language later doesn't change content that exists.
- [x] A failed save of the choice tells the user and restores the previous
      language.
- [x] CI fails if the language files don't match, or if a hard-coded string is
      added to JSX in `apps/web`.

## Repository facts this spec builds on

| Fact | Where |
| --- | --- |
| The web app shows the API's English `error` text as it is | `auth.api.ts`, `login-page.tsx` |
| The login page's "Network error" message is unreachable: a failed `fetch` rejects with an `Error`, so the browser's own text is shown | `login-page.tsx` |
| Two pages show the raw GraphQL client error | `home-page.tsx`, `document-page.tsx` |
| `users` is `@omit create,update,delete`, so GraphQL has no mutation for it. RLS already limits reads and updates to the user's own row | `001_create-users.ts`, `008_setup-visitor-role.ts` |
| Starter content is created in three places: sign-up (API), `create_project` and `start_plot` (SQL) | `auth/routes.ts`, `024_create-projects.ts`, `026_plotline-palette.ts` |
| Some labels are module-level constants, evaluated once at import | `status-menu.tsx`, `plot.constants.ts`, `sidebar.constants.ts`, `sidebar-footer-actions.tsx` |
| Some sentences are built from English parts (`countLabel`, drag announcements, "Show all …") | `plot.utils.ts`, `plot-dnd.ts`, `plot-filter-section.tsx` |
| `packages/ui` has about 20 strings in `components/ui/`, plus the toolbar's in `components/editor/` | `comment.tsx`, `block-suggestion.tsx`, `sidebar.tsx`, `turn-into-toolbar-button.tsx`, `plate-editor.tsx`… |
| Comment dates are fixed to `MM/dd/yyyy` and `5m` / `3h` / `1d` | `formatCommentDate` in `comment.tsx` |
| `clearAuth()` removes the stored user on sign-out and on a 401 | `shared/lib/auth.ts` |

## Design

### Library and language files

- **`i18next` + `react-i18next`.** It changes language in place, which an
  editor with unsaved text needs. Paraglide reloads the page by default.
- **One file per language:** `apps/web/src/locales/en-GB.json` and
  `es-ES.json`, nested by feature (`auth`, `document`, `editor`, `outline`,
  `plot`, `project`, `sidebar`, `common`, `errors`, `starter`). The file name is
  the language's code everywhere: in i18next, in `<html lang>`, in the API and
  in `users.locale`.
- `packages/ui` components read the same files with `useTranslation()`.
  Both packages must resolve to one copy of `react-i18next`, or the UI package
  shows raw keys. A web test that renders a `packages/ui` component in Spanish
  guards this.
- Libraries with English defaults for assistive technology get translated text
  too, such as the label of sonner's notification region.
- Both languages are bundled and loaded synchronously, so there is no loading
  state or flash. Load them on demand once there are enough languages for size
  to matter.
- Keys are typed from `en-GB.json`, so a wrong key fails `pnpm typecheck`.
- `en-GB` is the fallback language.

**Exception to "one file":** the sign-up content (project title, chapter title,
welcome document) stays in the API, because the API creates it in the same
transaction as the account. It moves from `welcome-document.ts` to
`apps/api/src/constants/starter-content.ts`, with one entry per language.
Sharing the JSON would mean a new workspace package in the API's build and
Dockerfile, for one short document.

### Writing strings

- Each message is a whole sentence with placeholders. Never join translated
  parts: Spanish needs gender and different word order. "Picked up plotline X"
  and "Picked up beat X" are therefore two keys.
- Counts use i18next plurals (`_one`, `_other`), not `count === 1`.
- Module-level constants hold keys, not text. Text is looked up at render.
- "Untitled card" is a display fallback, so it follows the interface language.
  "Untitled" and the other default names are saved as content, so they keep the
  language they were created in.

### Choosing the language

The interface language is the first of these that nudo supports:

1. `users.locale`, for a signed-in user
2. `navigator.languages`, in order: the exact code first, then the same base
   language (`es-MX` → `es-ES`)
3. `en-GB`

This is a small function of our own, not `i18next-browser-languagedetector`.
The plugin saves what it detects, which would turn a browser default into a
fixed choice.

`AuthUser` gains `locale`, stored with the user in `nudo_user`. That is the
local copy used for first paint, and `clearAuth()` already removes it. Keeping
the choice after sign-out would leave the next person on that device in a
language the login page gives them no way to change.

After first paint, the app shell reads `locale` from the API and applies it if
it differs, so a choice made on another device arrives without signing in
again. If that request fails, the stored copy stays in use.

### Saving the choice

New migration:

- `users.locale text NULL`. Null means "follow the browser".
- A `CHECK` on the format of a language tag, not on a list of languages, so a
  new language needs no migration. The web app treats a value it doesn't
  support as null.
- `set_locale(new_locale text)`, exposed as a GraphQL mutation. It runs with
  the caller's rights, so the existing RLS policy limits it to their own row.
  It raises an error when nobody is signed in.

`/auth/login` and `/auth/register` include `locale` in `user`.

The interface changes immediately and the save runs behind it. If the save
fails, the previous language comes back with an error toast.

### Language menu

A submenu in the sidebar user menu, next to **Projects ▸**, built from the
existing dropdown radio items:

- Each language is named in itself ("Español", never "Spanish") and carries its
  own `lang` attribute.
- The trigger has a languages icon, so it can be found by someone who can't
  read the current language.

### Starter content

| Created by | Change |
| --- | --- |
| Sign-up | `/auth/register` accepts `locale`. Missing means English; unsupported returns `400`. It selects the starter content only: `users.locale` stays null, because the user hasn't picked anything |
| `create_project` | Takes the chapter and document titles as arguments |
| `start_plot` | Takes the plotline name and beat names as arguments |
| New document, folder, plotline, beat | The web app already sends the name; it now comes from the language files |

A second migration drops the two SQL functions and recreates them with the new
required arguments. The names then live only in the language files.

Card 217 renames the default beats to Setup, Confrontation, Resolution. It is
not part of this work. If it hasn't shipped by then, it becomes an edit to
`en-GB.json`. The Spanish names fit both versions: **Planteamiento, Nudo,
Desenlace**.

### API errors

`error` becomes a stable code. The web app has a message under `errors.*` for
each code the user can act on: `missing_credentials`, `invalid_credentials`,
`email_taken` and `rate_limited`. Any other code shows the generic message.

| Status | Code | Replaces |
| --- | --- | --- |
| 400 | `missing_credentials` | Email and password are required |
| 400 | `unsupported_locale` | new |
| 400 | `malformed_json` | Malformed JSON body |
| 401 | `invalid_credentials` | Invalid credentials |
| 401 | `missing_token` | No token provided |
| 401 | `invalid_token` | Invalid or expired token |
| 409 | `email_taken` | Email already registered |
| 413 | `body_too_large` | Request body too large |
| 429 | `rate_limited` | Too many requests, please try again later |
| 500 | `internal_error` | Registration failed, Login failed, Internal server error |

When the API can't be reached, the login page shows the translated network
message. `home-page.tsx` and `document-page.tsx` show a translated message
instead of the raw client error.

### Dates and numbers

One shared set of helpers built on `Intl` replaces the `toLocale*String()`
calls in `word-count-strip`, `outline-row`, `save-bar` and
`document-inspector`, and `formatCommentDate` in `comment.tsx`.

They use the browser's regional variant when it has the same base language as
the interface, and the interface language otherwise. An American keeps
`12/24/2026` with the `en-GB` interface, and a Mexican keeps Mexican formats
with `es-ES`.

Spanish from Spain doesn't separate four-digit numbers: `1234`, then `12.345`.
That is correct, not a bug.

### Spanish

`es-ES.json` is in Spanish from Spain and addresses the user as "tú". Every
Spanish-speaking browser gets it.

Terms to use throughout:

| English | Spanish |
| --- | --- |
| Story / Plot / Characters | Historia / Argumento / Personajes |
| Manuscript / Draft | Manuscrito / Borrador |
| Plotline / Main plot | Trama / Trama principal |
| Beat | Hito |
| POV | Punto de vista |
| To write / Drafting / Done | Por escribir / En borrador / Terminado |
| Chapter One | Capítulo uno |
| Untitled | Sin título |

## Guarding against regressions

- **Language files test:** every file has the same keys as `en-GB.json`,
  ignoring plural suffixes, and the same placeholders per key. No value is empty.
- **Lint:** `eslint-plugin-i18next` reports literal text in JSX and in
  `aria-label`, `title`, `placeholder` and `alt`, for `apps/web`. It is a new
  dev dependency. It doesn't see toasts or other strings outside JSX, JSX
  passed as a prop, or attributes on `<a>` and `<svg>`, so those still rely on
  review.
- `packages/ui/src/components/ui/` stays outside lint until card 215 brings it
  in.

## Editing `packages/ui/src/components/ui/`

These files can now be edited, so their strings are translated in place. The
"do not modify" lines in `CLAUDE.md` and `README.md` are removed as part of this
work. The rest of card 215 (linting the folder, updating the accessibility
specs) stays in that card.

## Testing

| Layer | Covers |
| --- | --- |
| Web unit | Language selection, `Intl` helpers, language files test |
| Web integration | Switching from the menu, failed save restores the language, `<html lang>`, sign-out returns to the browser language, translated API and network errors, a `packages/ui` component in Spanish |
| API integration | Error codes; `/auth/register` with a valid, missing and unsupported `locale`; `set_locale` sets, clears and rejects a malformed value; `create_project` and `start_plot` use the given names |
| RLS isolation | User B can't read or change user A's `locale`; an anonymous `set_locale` changes nothing |
| Storybook | Language menu; a toolbar control to view any story in Spanish |
| E2E | With a Spanish browser: register, see Spanish starter content, type, switch to English without losing the text, reload, still English |
| Accessibility | The Language submenu is added to `a11y.spec.ts` |
| By hand | Every screen in Spanish, for text that is cut off: Spanish strings are often longer |

Existing tests keep asserting English text.

## Delivery

Two PRs, because `main` is deployed and a half-translated app shouldn't be
selectable:

1. **Move the strings.** Library, `en-GB.json`, typed keys, lint rule, API error
   codes, `Intl` helpers. English users see no change except the corrected
   error messages and comment dates.
2. **Add Spanish.** `es-ES.json`, the language files test, migration, language
   selection, menu, starter content.

After PR 2, adding a language means adding its JSON file, its entry in the web
and API lists of supported languages, and its sign-up content.

Both PRs need `/security-review`: the first changes auth responses and adds
dependencies, the second adds a migration and new input to `/auth/register`.

## Out of scope

- The marketing site, which will have its own switcher.
- A switcher on `/login` and `/register`.
- Translating existing content, or the names of existing projects and plots.
- A language setting per manuscript. The editor inherits `<html lang>`, so
  someone writing in English with a Spanish interface may get the wrong
  spellchecking or screen-reader voice. This already happens today to anyone
  not writing in English.
- The browser's own form validation messages, which follow the browser.
- Developer-facing text: thrown invariants, logs and database exceptions.
- Right-to-left languages.
