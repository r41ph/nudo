# Implementation Plan: Marketing site and docs

> Spec: `docs/specs/marketing-site.md` (approved)
> Design handoff: `docs/design-handoffs/marketing-site/README.md`
> Branch / worktree: `feat/marketing-site` at `../nudo-worktrees/marketing-site`
> Tasks: `docs/specs/marketing-site.tasks.md`

## Overview

A new workspace, `apps/site`, builds static HTML with Astro. The web image builds it next to the SPA, and nginx decides which one answers each path. The SPA gains `/app` and a working `/register`. Nothing changes in the API.

The order keeps production safe: the app changes come first and are harmless alone. Visitors see nothing new until the last step, when nginx starts serving the site at `/`.

## Dependency graph

```
T1 SPA: /app route, /register mode      T2 apps/site scaffold, tokens, fonts
              │                                   │
              │                         T3 layout: header, footer, 404, strings
              │                                   │
              │                    ┌──────────────┴──────────────┐
              │              T4 Clip component            T5 docs collection + template
              │                    └──────────────┬──────────────┘
              │                         T6 docs content (11 pages)
              │                         T7 home page
              │                         T7b Spanish pages
              │                                   │
              └───────────────┬───────────────────┘
                   T8 signed-in header
                   T9 SEO and sharing
                   T10 image, nginx, dev proxy
                   T11 e2e, axe, Lighthouse, CI
                   T12 docs, review, PR
```

## Layout

```
apps/site/
├── astro.config.mjs          site URL, i18n, fonts, sitemap, Tailwind, dev proxy
├── package.json              @nudo/site: dev, build, preview, typecheck
├── public/                   favicon.svg, robots.txt, og-image.png
└── src/
    ├── content.config.ts     docs collection + home schema
    ├── content/en/, es/      English from the handoff, Spanish written in T7b
    ├── i18n/en.ts, es.ts     header, footer, badge, prev/next strings
    ├── assets/media/         pictures, posters, clips, drawings
    ├── styles/global.css     imports @nudo/ui's tailwind.css
    ├── layouts/              base-layout.astro, docs-layout.astro
    ├── components/           site-header, site-footer, clip, hero, board-frame, docs-nav, badge…
    └── pages/                index.astro, docs/index.astro, docs/[slug].astro, 404.astro
```

## Architecture decisions

- **Tokens come from `@nudo/ui`.** `global.css` imports its `tailwind.css`, as `apps/web/src/index.css` does. That gives the site the app's exact colours, and dark theme later without extra work. No hex values in components.
- **Dependencies:** `astro`, `@astrojs/sitemap`, `@tailwindcss/vite`, `tailwindcss`, `@nudo/ui`; `@astrojs/check` and `typescript` for type checking. Anything else is "ask first". Versions seen on 24 December 2026: astro 7.5.3, @astrojs/sitemap 3.7.8, @astrojs/check 0.9.12.
- **Vite versions:** `apps/web` is on Vite 7 and Astro 7 brings its own. pnpm keeps them apart. Don't hoist or override Vite to unify them.
- **Pictures** go through Astro's image pipeline, so they get dimensions, responsive sizes and fingerprints. Clips are imported by URL for the fingerprint.
- **Clips in Markdown.** Guides use normal image syntax with an `.mp4` source. A small Markdown plugin or a custom `img` mapping turns those into the Clip component. Decide in T4 with context7. If Markdown can't do it cleanly without raw HTML, ask before adding MDX.
- **One image, two builds.** Extending `apps/web/Dockerfile` keeps Dokploy's configuration unchanged. `apps/site` becomes part of the `nudo-web` deploy.
- **Dev:** the site's dev server proxies `/login`, `/register`, `/app`, `/project`, and the SPA's module paths to Vite on 5173, or, if that gets fiddly, it links to a `PUBLIC_APP_URL` in development only. Production links stay relative.

## Risks

| Risk | Mitigation |
| --- | --- |
| nginx sends an app path to the site, and writers get a 404 | The `curl` table in T10 covers every path in spec §5, and runs before the PR |
| Someone with an old tab open at `/` during the deploy | The old bundle keeps working until a reload, and then they get the home page, with **Open Nudo** |
| Tests start at `/` (`page.goto('/')` in three e2e files) | The SPA keeps its `/` → `/app` redirect, so they pass unchanged |
| `.nvmrc` bump breaks a native module (`bcrypt`) | Do it as the first commit of T2 and run the full CI before continuing |
| ESLint and jsx-a11y don't read `.astro` files | axe on every page at two widths. Don't add an ESLint plugin without asking |
| Astro's `dist` differs from its dev server | E2E and axe run against the built site |
| The copy changes after review | It's all in `content/` and `i18n/` |

## Rollback

Revert the merge commit and redeploy `nudo-web`. There is no data or migration, and `/app` disappearing is harmless because `/` handles signed-in visitors again.
