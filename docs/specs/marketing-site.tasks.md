# Tasks: Marketing site and docs

> Plan: `docs/specs/marketing-site.plan.md` · Spec: `docs/specs/marketing-site.md`
> Design: `docs/design-handoffs/marketing-site/`
> Query context7 before using Astro, React Router, Playwright or Tailwind APIs.
> **Don't push or open a PR without Ralph's go-ahead.** A push to `main` deploys.

## Before you start

- [x] Ralph has confirmed the four decisions in spec §15.
- [ ] `plot-beat-names` is merged, or planned to be live before this is.

## Phase 1: The app

## Task 1: `/app`, and `/register` that registers

**Acceptance criteria:**
- [x] Tests first: `/register` shows "Create Account"; `/login` shows "Sign In"; the toggle still works; `/app` does what `/` did; `/` redirects to `/app`.
- [x] `APP_HOME = '/app'` in `shared/lib/routes.ts`. The four places in spec §3 use it.
- [x] `/app` renders `ProjectRedirect`. `/` renders a redirect to it.
- [x] The login page takes its mode from the route. The toggle changes the address, so Back and refresh behave.
- [x] Tests that expect `/` are updated: `use-auth.test.ts`, `use-project-mutations.test.ts`, `app.test.tsx`.
- [x] `register.spec.ts` starts at `/register` without pressing the toggle.

**Verification:** `pnpm test:web login-page use-auth use-project-mutations app.test` · `pnpm test:e2e register projects a11y`
**Dependencies:** None · **Scope:** S

### Checkpoint: safe to release alone
Existing journeys pass, and nothing a visitor sees has changed except a correct register form.

## Phase 2: Foundation

## Task 2: Scaffold `apps/site`

**Acceptance criteria:**
- [x] First commit: `.nvmrc` to 24. Install, lint, typecheck and tests pass on it.
- [x] `apps/site` builds one empty page, with the scripts `dev`, `build`, `preview`, `typecheck`. `pnpm dev` and `pnpm typecheck` pick it up.
- [x] Tokens come from `@nudo/ui`. Geist, Inter and Newsreader are self-hosted, in only the weights and styles in the handoff.
- [x] `trailingSlash: 'never'`, `site: 'https://nudo.ink'`, i18n with `en` as default and no prefix, and `es` under `/es`.
- [x] The built page makes no request to another origin.
- [x] `pnpm audit --prod --audit-level=high` is green.

**Verification:** `pnpm --filter @nudo/site build && pnpm typecheck && pnpm lint`
**Dependencies:** Decisions 1 and 2 · **Scope:** M

## Task 3: Layout, strings and 404

**Acceptance criteria:**
- [x] Base layout: `lang`, title, description, skip link, `header`, `main`, `footer`.
- [x] Header: logo to `/`, Docs, Log in. Language menu per spec §7, linking to the same page in the other language.
- [x] Footer: logo and one link (Docs on the home page, Home on the docs).
- [x] 404 page per spec §8.
- [x] All strings come from `i18n/en.ts` and `i18n/es.ts`. A key missing from either fails the type check.
- [x] Works at 320px and at 200% zoom.

**Dependencies:** T2 · **Scope:** S

## Phase 3: Pages

## Task 4: Clip component

**Acceptance criteria:**
- [x] Everything in spec §9 "Clip", with one shared script for all clips on a page.
- [x] The button's name says what it controls and its state, e.g. "Pause: dragging a card".
- [x] A test page or fixture covers: playing, paused, reduced motion, no JavaScript.
- [x] A Markdown image with an `.mp4` source renders a Clip.

**Dependencies:** T3 · **Scope:** M

## Task 5: Docs collection and template

**Acceptance criteria:**
- [x] Schema per spec §8. A missing field or unknown group fails the build.
- [x] Sidebar on wide screens and "All topics" up to 860px, both generated, with `aria-current="page"`.
- [x] Previous/next follow the sidebar order.
- [x] The in-development badge shows on the page and nowhere else it isn't in the design.
- [x] Headings have ids, so sections can be linked.

**Dependencies:** T3 · **Scope:** M

## Task 6: The 11 docs pages

**Acceptance criteria:**
- [x] Content copied from the handoff's `content/en/docs`, with media paths updated.
- [x] Docs home matches `pages/docs-index.html`. Its cards come from the collection, plus a picture per guide.
- [x] The drawn placeholders in Characters and Invite your editor are built from `pages/docs-characters.html` and `pages/docs-editors.html`.
- [x] The plot board picture scrolls sideways on phones, and works from the keyboard.
- [x] Every page matches its screenshots at both widths. On phones the clips follow the README's crop (172%), not the 200% in the docs' screenshots, which cuts lines off.

**Dependencies:** T4, T5 · **Scope:** M

## Task 7: Home page

**Acceptance criteria:**
- [x] All sections, in the order of `content/en/home.yaml`, with copy read from it.
- [x] Hero per spec §9: labels are real text, line up with their threads at every width from 320px, and the drawing is described once.
- [x] *principio*, *nudo* and *desenlace* have `lang="es"`.
- [x] The characters and editor examples are HTML, not pictures.
- [x] Meets the budgets in spec §11.
- [x] Matches `screenshots/home-1440.webp` and `home-390.webp`.

**Dependencies:** T4 · **Scope:** L

## Task 7b: Spanish pages

**Acceptance criteria:**
- [x] `content/es/` has the home page and the 11 docs pages, per spec §7. A page in one language only fails the build.
- [x] Names of buttons and features match `es-ES.json` on `feat/i18n-spanish`.
- [x] Layouts hold with the longer Spanish text at 320px, 390px and 1440px.
- [x] The Spanish follows the reviewed wording on `feat/i18n-spanish`, as Ralph asked.

**Dependencies:** T6, T7 · **Scope:** M

### Checkpoint: review the pages
Ralph looks at the built site before it is connected to the domain.

## Phase 4: Connect

## Task 8: Signed-in visitors

**Acceptance criteria:**
- [x] Spec §6, in the header of every page.
- [x] The key name isn't a loose duplicate: add a test that fails if the site's key and `TOKEN_KEY` in `apps/web/src/shared/lib/auth.ts` differ.
- [x] The button doesn't visibly change from **Log in** to **Open Nudo** (check with CPU throttling).
- [x] `/security-review` run on this change.

**Dependencies:** T1, T7b · **Scope:** S

## Task 9: SEO and sharing

**Acceptance criteria:**
- [x] Spec §10, on every page.
- [x] No two pages share a title or description.

**Dependencies:** T6, T7 · **Scope:** S

## Task 10: Image and nginx

**Acceptance criteria:**
- [x] `apps/web/Dockerfile` copies `apps/site`'s manifest and source, builds both, and puts them in `html/app` and `html/site`.
- [x] `nginx.conf` implements spec §5.
- [x] Every path in the container check in spec §12 answers as listed. Paste the output in the PR.
- [x] Local development: links between site and app work, and `CLAUDE.md` says how to run them.

**Verification:** `docker build -f apps/web/Dockerfile --build-arg VITE_API_URL=http://localhost:3001 -t nudo-web:local .`
**Dependencies:** T8, T9 · **Scope:** M

## Task 11: E2E, accessibility and CI

**Acceptance criteria:**
- [x] `marketing.spec.ts` per spec §12, against the built site behind the same routing as production.
- [x] axe on every site page at 1440px and 390px. `KNOWN_VIOLATIONS` stays empty.
- [x] Lighthouse covers `/` and `/docs/plot-board`.
- [x] CI builds and type-checks `apps/site`.
- [x] By hand (scripted in a real browser): keyboard only, 200% zoom, 320px, JavaScript off, reduced motion.

**Dependencies:** T10 · **Scope:** M

## Task 12: Docs and PR

**Acceptance criteria:**
- [x] `docs/deploy.md`: the `nudo-web` image now holds the site, and which paths go where.
- [x] `CLAUDE.md`: `pnpm dev:site`, the `apps/site` layout, and how to add a guide.
- [x] `.claude/rules/security.md`: no third-party scripts on `nudo.ink`, and why.
- [x] The guides were checked against the app, including "Add a comment" (spec §13). The guide now says how to switch the comment and suggestion tools on. Still open in the app: the box for a new comment opens in the window's top-left corner.
- [x] Spec status updated. **Ralph says yes** before the push and the PR.
- [ ] After the deploy: run the container check against `https://nudo.ink`, signed out and signed in.

**Dependencies:** All · **Scope:** S
