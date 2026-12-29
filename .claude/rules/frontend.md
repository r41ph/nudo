---
description: React frontend architecture and conventions for apps/web
paths:
  - 'apps/web/src/**'
---

## Feature boundaries

Features are self-contained. Never import from another feature's internals.

- Bad: `import { X } from '@web/features/document/hooks/use-document'` (used inside the `folder` feature)
- Good: move the shared code to `src/shared/` first, then import from there

## Accessibility

UI meets WCAG 2.2 AA. The boundaries, gates and exceptions are in
[`accessibility.md`](accessibility.md).

## Text and translations

All interface text lives in `apps/web/src/locales/en-GB.json`, including the
text of `packages/ui`. Lint reports literal text in JSX and in `aria-label`,
`title`, `placeholder` and `alt`. It misses toasts, constants, other props, JSX
passed as a prop, attributes on `<a>` and `<svg>`, and `packages/ui`, so check
those yourself.

- Components call `useTranslation()`. Pure functions take `t` as an argument.
  Other code calls `i18n.t` when it runs, never at module level, or the text
  stays in the first language.
- One key per whole sentence, with placeholders. Never join translated pieces.
  - Bad: `t('delete') + ' ' + name`
  - Good: `t('document.deleteNamed', { name })`
- Plurals go through `count` and `_one` / `_other` keys, not a ternary.
- Constants hold the key, typed with `ParseKeys`, and the component translates it.
- Dates and numbers go through `useFormatters()`.
- New text goes into every language file in the same change, or `locales.test.ts`
  fails.
- The language on screen comes from `useLanguage()`. Never key a component on
  it: that remounts the editor and loses unsaved text.

To add a language (no migration needed):

1. Add `apps/web/src/locales/<code>.json` with every key of `en-GB.json` and the
   plural forms that language needs.
2. Add the code to `SUPPORTED_LOCALES` in `shared/lib/locale.ts`. Typecheck then
   points to `i18n.ts` and to the language's own name in `language-submenu.tsx`.
3. Add its text to `apps/api/src/constants/starter-content.ts`. Without it,
   sign-up in that language fails with `400`.
4. Add it to the toolbar in `packages/ui/.storybook/preview.js` and to the file
   list in `locales.test.ts`.
5. Check every screen in it, at 1280 px and at mobile width.

## Library APIs

Before writing or changing code that uses a third-party library's API, look it up in context7 for the version `apps/web/package.json` installs. APIs change between versions, and training data is often out of date or for another version.

## GraphQL

No codegen — all queries and mutations are raw strings in `features/<name>/api/`. The shared client at `@web/shared/lib/graphql-client.ts` handles JWT headers. Never instantiate a new GraphQL client inside a feature.

## Error handling

Never swallow errors or hide them behind silent fallbacks.

- Surface failures to the user — render the TanStack Query `isError`/`error` state, don't show stale or empty content as if the request succeeded.
- Mutations that can fail visibly (autosave, settings sync) must reflect the failure in the UI (e.g. the SaveBar), not just `console.error`.
- Don't `catch` and continue with a default value unless the fallback is genuinely correct behavior; if you do, comment why.
