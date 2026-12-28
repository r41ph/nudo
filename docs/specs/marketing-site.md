# Spec: Marketing site and docs

> Status: Implemented, awaiting review and PR
> Branch: `feat/marketing-site`
> Depends on: `docs/specs/plot-beat-names.md` (must be live before this site is, see §13)
> Design handoff: `docs/design-handoffs/marketing-site/README.md`
> Plan: `docs/specs/marketing-site.plan.md` · Tasks: `docs/specs/marketing-site.tasks.md`

## 1. Objective

`nudo.ink` currently sends signed-out visitors straight to `/login`. There is nothing that says what Nudo is.

This adds a public **home page** at `https://nudo.ink/` and **11 docs pages** under `/docs`. Visitors learn what Nudo does, read short guides, and register or log in. People who are already signed in can read all of it too, and reach their manuscript with **Open Nudo**.

### User stories

- As a visitor, I can understand what Nudo is from the first screen, and register or log in from it.
- As a visitor, I can read a short guide with a picture or clip for each feature.
- As a visitor on a phone, I get a layout made for a phone.
- As a signed-in writer, I can visit the home page and the docs, and open my manuscript from either.
- As a Spanish speaker, I can read the site in Spanish.
- As a visitor, I can tell which features are still in development.
- As someone with motion sensitivity, I can pause every clip, and none plays by itself if I asked for reduced motion.

## 2. Scope

**In:** home page, 11 docs pages, a 404 page, routing between site and app, SEO basics, `/register` opening on the register form. English and Spanish, light theme.

**Out, each a later piece of work:**

- **Spanish pictures and clips.** The Spanish pages use the English captures until the app's Spanish is live and they can be retaken.
- **Dark theme.** Use the tokens so it can be added without rewriting components.
- **Copy review.** The copy is a draft. Keep it in content files so it can change without touching components.
- Characters and Invite your editor as features. Their docs pages only say they are in development.
- Pricing, blog, newsletter, search, analytics.

## 3. Repository facts

| Question | Answer from the repo (at `c9f9c8d`, before Task 1) |
| --- | --- |
| Web app | `apps/web`: Vite SPA, React Router (`src/app/routes/router.tsx`) |
| `/` today | `ProjectRedirect`: signed out → `/login`; signed in → last project |
| Login and register | Both routes render `LoginPage`. It starts with `isRegister = false`, so **`/register` shows the Sign In form** |
| Places that go to `/` | `use-auth.ts:23`, `login-page.tsx:30`, `project-layout.tsx:31`, `use-project-mutations.ts:83` |
| Session | JWT in `localStorage` under `nudo_token` (`src/shared/lib/auth.ts`) |
| Hosting | One Dokploy app for `nudo.ink` and `www.nudo.ink`, built from `apps/web/Dockerfile`, served by nginx (`docs/deploy.md`) |
| nginx | Every unknown path falls back to the SPA's `index.html` |
| Tokens | `packages/ui/src/tailwind.css`, light and `.dark` |
| Node / pnpm | `.nvmrc` 22.13 · pnpm 11.3.0 |

## 4. Architecture

**A separate static site, `apps/site`, built with Astro and shipped in the same nginx image as the app.**

| Option | For | Against |
| --- | --- | --- |
| **Static site in `apps/site` (chosen)** | Real HTML for search engines and link previews. Almost no JavaScript. Docs are Markdown. Spanish routes are built in. | New workspace and a new dependency |
| Routes inside the SPA | No new tooling | Visitors download and run React to read text; pages are empty without JavaScript; marketing and app deploy as one bundle |
| Separate Dokploy service | Independent deploys | Path routing between two services on one domain has to live in Dokploy's UI, outside git |

The latest Astro on 24 December 2026 is **7.5.3, which needs Node ≥ 22.23.4. The repo's `.nvmrc` is 22.13**, and CI installs that version. Both Dockerfiles already use Node 24, so set `.nvmrc` to `24`. Everything that runs on Node (CI, hooks, tests, native modules) has to work on it before anything else builds on top. Check the versions again when you start.

**No client framework.** Pages use `.astro` components and small inline scripts. Don't add React to `apps/site`.

## 5. Routes

| Path | Served by | Notes |
| --- | --- | --- |
| `/` | site | Signed in or out (§6) |
| `/docs`, `/docs/<slug>` | site | Slugs in §8 |
| `/es`, `/es/docs`, `/es/docs/<slug>` | site | Spanish, same slugs |
| `/_astro/*` | site | Fingerprinted, cached for a year |
| `/robots.txt`, `/sitemap*.xml`, `/favicon.svg` | site | |
| `/login`, `/register` | app | |
| `/app` | app | **New.** Renders `ProjectRedirect` |
| `/project/*` | app | Unchanged |
| `/assets/*` | app | Unchanged |
| anything else | site | Real `404` status with the 404 page |

- No trailing slashes: `/docs/plot-board`, not `/docs/plot-board/`.
- In the SPA, keep a `/` route that redirects to `/app`. Production never serves it on a page load, but the dev server, tests and client-side navigation can still reach it.

### nginx

The image holds two builds, `html/app` and `html/site`. Sketch, to verify with the checks in §12:

```nginx
location /assets/  { root /usr/share/nginx/html/app;  add_header Cache-Control "public, max-age=31536000, immutable"; try_files $uri =404; }
location /_astro/  { root /usr/share/nginx/html/site; add_header Cache-Control "public, max-age=31536000, immutable"; try_files $uri =404; }

location ~ ^/(app|login|register)/?$ { root /usr/share/nginx/html/app; add_header Cache-Control "no-cache"; try_files /index.html =404; }
location /project/                   { root /usr/share/nginx/html/app; add_header Cache-Control "no-cache"; try_files /index.html =404; }

location / {
    root /usr/share/nginx/html/site;
    add_header Cache-Control "no-cache";
    error_page 404 /404.html;
    try_files $uri $uri/index.html =404;
}
```

## 6. Signed-in visitors

- No page redirects. Signed-in visitors can read the home page and the docs.
- On every page, the header button reads **Open Nudo** and links to `/app` instead of **Log in**. A small inline script checks whether `nudo_token` exists, before the header paints, so the button doesn't change in view.
- **Start writing** links to `/register` for everyone. The app sends signed-in visitors on to their manuscript.
- The script only checks that the key exists. It never reads, decodes or sends the token. An expired token still ends at `/login`, because the app decides.
- Wrap the read in `try/catch`. If storage is blocked, treat the visitor as signed out.
- Without JavaScript the page works and shows **Log in**.

## 7. Languages

- English is the default locale at the root (`/`, `/docs/...`). Spanish lives under `/es`. Both ship in the first release.
- The Spanish copy is written for this site, as a draft for Ralph's review. It's Spanish from Spain, with "tú", and uses the app's own terms from `es-ES.json` on `feat/i18n-spanish` (Beat is "Hito", Plotline is "Trama").
- Use Astro's i18n routing with `prefixDefaultLocale: false`, and content under `content/<locale>/`.
- UI strings (header, footer, "Previous", "Next", "In development") come from one file per locale, never from inside components.
- The header's language menu is always shown. Each entry links to **the same page in the other language**, so every page must exist in both; a missing one fails the build.
- Pages link their translation with `hreflang`. No automatic redirect by browser language.
- "Nudo" is both the brand and the Spanish word for the second act. Don't translate the brand, and keep `lang="es"` on Spanish words inside English copy.

## 8. Pages

### Home

Section order, copy and media: `content/en/home.yaml` in the handoff. Layout: `pages/home.html`.

### Docs

| Slug | Page | Group |
| --- | --- | --- |
| `/docs` | Docs home | Start here |
| `getting-started` | Getting started | Start here |
| `projects` | Projects | Start here |
| `outline` | The outline | Write |
| `writing` | Writing and focus mode | Write |
| `toolbar` | Customise your toolbar | Write |
| `details` | Details and notes | Write |
| `comments` | Comments and suggestions | Write |
| `plot-board` | The plot board | Plan |
| `characters` | Characters | In development |
| `editors` | Invite your editor | In development |

- Each guide is a Markdown file in a content collection, validated by a schema: `title`, `description`, `group`, `order`, `status` (`available` or `inDevelopment`).
- The sidebar, the "All topics" menu on phones, and the previous/next links are all generated from the collection. Nothing is listed twice.
- `inDevelopment` pages show the badge.

### 404

Not designed. Use the docs header and footer, one heading, one sentence, and links to Home and Docs.

## 9. Components with behaviour

**Clip.** Seven looping clips. The design uses animated WebP, which can't be paused; the handoff includes MP4 and poster versions. **Ship those.**

- `<video muted loop playsinline preload="none" poster>`, 1280×800, with explicit dimensions so nothing shifts.
- Plays when at least half visible and pauses when it leaves.
- Always has a visible pause/play button of at least 24×24px with a name that includes what it controls. This is required by WCAG 2.2.2, because clips start on their own and loop for longer than five seconds.
- With `prefers-reduced-motion: reduce`, it shows the poster and waits for the button.
- Without JavaScript, it shows native `controls`.

**Hero drawing.** Two SVGs, wide and phone, switched at 700px. The stage names are **real text beside the drawing**, not part of it. One accessible description, not two: hide whichever drawing is not in use from screen readers too.

**Swipeable board.** Up to 640px, the plot board picture is wider than its frame and scrolls sideways. The scrolling element needs `tabindex="0"`, `role="region"` and an `aria-label`, so it works from the keyboard.

**Docs menu on phones.** A native `<details>`, up to 860px.

## 10. SEO and sharing

- Unique `<title>` and `<meta name="description">` per page, from content.
- Canonical URLs on `https://nudo.ink`, because `www` serves the same pages.
- Open Graph and Twitter tags. Share image: `media/og-image.png` (1200×630).
- `sitemap.xml` with the site's pages only, and `robots.txt` that disallows `/app` and `/project/`.

## 11. Security, privacy and performance

The site shares an origin with the app, and the app's session token is in `localStorage`. **Any script on these pages could take over an account.** So:

- **No third-party scripts**, embeds, tag managers or analytics.
- No `set:html` and no raw HTML in Markdown.
- **Self-host the fonts** (Geist, Inter, Newsreader) with Astro's Fonts API, so visitors' addresses don't go to Google and text appears sooner. Changing how the app loads its fonts is out of scope.

Budgets for the home page, on the production build:

- No client framework, and under 10 KB of JavaScript, compressed.
- No clip downloads before it is near the viewport.
- Cumulative Layout Shift under 0.1.

## 12. Testing

Per `.claude/rules/testing.md`:

- **Web:** update the tests that expect `/` (`use-auth.test.ts`, `use-project-mutations.test.ts`, `app.test.tsx`). Add: `/register` opens the register form; `/login` opens the sign-in form; `/app` behaves as `/` did; `/` redirects to `/app`.
- **E2E (`e2e/site/`, run by `pnpm test:site`), against both builds behind the production `nginx.conf`.** It has its own Playwright config, so the app's suite doesn't build the site:
  - home → Start writing → register form; home → Log in → sign-in form;
  - a visitor with a session who opens `/` stays there, and **Open Nudo** takes them to their manuscript;
  - the language menu on a guide opens the same guide in Spanish, and back;
  - every internal link on every page resolves (crawl them, no hand-written list);
  - a clip can be paused, and doesn't start with reduced motion.
- **Accessibility:** every page scanned with axe in `e2e/site/a11y.spec.ts`, at 1440px and 390px. Add `/` and `/docs/plot-board` to `lighthouserc.cjs`.
- **Container:** build the image and check with `curl -I`: `/`, `/docs/plot-board`, `/es`, `/es/docs/plot-board`, `/login`, `/register`, `/app`, `/project/x/plot` return `200`; `/nope` and `/assets/nope.js` return `404`; `/_astro/*` and `/assets/*` are immutable; HTML is `no-cache`.
- **By eye:** compare with `screenshots/` at 1440px and 390px; check 320px and 200% zoom.

Storybook doesn't cover `.astro` files. The axe scans replace it here.

## 13. Release order

1. `plot-beat-names` is live. Otherwise the docs promise names the app doesn't create.
2. Check the guides against the app. In particular, **"Add a comment"** (`comments.md`): in a local run on 23 December, the toolbar's comment button highlighted the text but opened no box for a new comment. Confirm it works in production, fix it separately, or change the guide.
3. The app's Spanish (`feat/i18n-spanish`) is live. Otherwise the Spanish guides name buttons that the app still shows in English.
4. This site.

## 14. Boundaries

**Always**
- Take colours from `packages/ui/src/tailwind.css`. The handoff maps every colour in the design.
- Keep copy in content files.
- Look up Astro's API in context7 for the installed version.

**Ask first**
- Any dependency beyond the ones in the plan.
- New colour tokens.
- Changing copy, other than typos.
- Anything about the token or auth beyond §6.

**Never**
- Third-party scripts on `nudo.ink`.
- Push, open a PR or deploy without Ralph's explicit go-ahead. A push to `main` deploys.
- Copy the design files' HTML into the site. They are a reference.

## 15. Decisions

1. Astro in a new `apps/site` (§4).
2. `.nvmrc` goes from 22.13 to 24 (§4).
3. Signed-in visitors can open the home page and the docs (§6).
4. The language menu and the Spanish pages ship in the first release (§7).

## 16. Success criteria

- [ ] `nudo.ink` shows the home page to everyone, and matches the design at 1440px and 390px.
- [ ] All 11 docs pages exist in English and Spanish, and their navigation is generated from content.
- [ ] Signed-in visitors see **Open Nudo** on every page, and it opens their manuscript.
- [ ] The language menu switches between the two versions of the same page.
- [ ] **Start writing** opens the register form.
- [ ] Every page is readable with JavaScript off.
- [ ] Unknown URLs return a real `404`.
- [ ] No request goes to a third party.
- [ ] Every clip can be paused, and none starts with reduced motion.
- [ ] axe reports no WCAG 2.2 AA violations on any page at either width, with nothing added to a baseline.
- [ ] Existing app journeys still pass.
- [ ] Changing a sentence, or adding a guide, needs no component change.
