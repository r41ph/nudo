# Handoff: Marketing site and docs (—nudo.)

> Spec: `docs/specs/marketing-site.md` (behaviour, routing and scope are defined there)
> Source: Claude Design canvas "Nudo marketing site", page **Final**, exported 24 December 2026

## Overview

A public home page and 11 docs pages for `nudo.ink`. The idea of the home page: **a tangled idea goes in, a novel in three acts comes out.** The hero drawing carries it, a tangle of three threads that opens into Setup, Confrontation and Resolution. The rest of the page stays quiet around it.

## About the design files

`pages/*.html` are **references, not code to copy**. They use inline styles and hex colours. Build them as Astro components with the existing tokens.

Open any of them in a browser; links between them work. Only the fonts load from the network. The two items in the language menu go nowhere.

**Fidelity: high** for layout, sizes, hierarchy and media. **Copy is a draft.**

## Screens

`screenshots/<page>-1440.webp` and `screenshots/<page>-390.webp` for every page:

| Page | File | Site path |
| --- | --- | --- |
| Home | `home` | `/` |
| Docs home | `docs-index` | `/docs` |
| Getting started | `docs-getting-started` | `/docs/getting-started` |
| Projects | `docs-projects` | `/docs/projects` |
| The outline | `docs-outline` | `/docs/outline` |
| Writing and focus mode | `docs-writing` | `/docs/writing` |
| Customise your toolbar | `docs-toolbar` | `/docs/toolbar` |
| Details and notes | `docs-details` | `/docs/details` |
| Comments and suggestions | `docs-comments` | `/docs/comments` |
| The plot board | `docs-plot-board` | `/docs/plot-board` |
| Characters | `docs-characters` | `/docs/characters` |
| Invite your editor | `docs-editors` | `/docs/editors` |

## Differences between these files and what to build

| In the design files | Build |
| --- | --- |
| Language menu in the header | Hidden until a second language exists |
| **Log in** in the docs header | **Open Nudo** for visitors with a session |
| Links to `https://nudo.ink/login` and `/register` | Relative: `/login`, `/register` |
| Clips as animated WebP | MP4 with poster and a pause button (not drawn; use a small round button in the bottom-right corner of the clip) |
| Fonts from Google | Self-hosted |
| Hex colours | Tokens, below |
| No 404 page | Spec §8 |

## Visual values

| | Value |
| --- | --- |
| Page width | 1280px max, centred, 32px side padding |
| Home headline | Geist 700, `clamp(44px, 8.4vw, 122px)`, line height 0.95, tracking −0.055em. The full stop is terracotta |
| Home section headings | Geist 700, `clamp(34px, 4.6vw, 64px)`, line height 1.02, tracking −0.045em, balanced wrapping. Paired sections (Every chapter remembers, Argue with your draft): `clamp(28px, 2.8vw, 38px)` |
| Closing heading | Geist 700, `clamp(40px, 6vw, 84px)`, line height 0.98 |
| Docs title | Geist 700, `clamp(38px, 4.6vw, 60px)`, line height 1.02 |
| Docs section headings | Geist 700, 28px, tracking −0.03em, 60px above |
| Body | Inter 400, 17px, line height 1.6 |
| Serif | Newsreader: the *nudo* paragraph (`clamp(27px, 3.2vw, 44px)`), docs intros (`clamp(21px, 2vw, 26px)`), small feature titles |
| Space between home sections | 136–144px |
| Picture frames | 1px `--border`, 10px radius |
| Main button | `--primary` / `--primary-foreground`, 6px radius, 14px × 24px padding, weight 500 |
| Docs layout | 232px sidebar, 72px gap, 780px text column, 660px paragraphs |

### Hero

- **Wide (over 700px):** the drawing fills the page to the left of the labels, edge to edge. The labels are Inter 600, `clamp(15px, 1.95vw, 28px)`, in a grid beside it with rows `15.5fr 23fr 23fr 23fr 15.5fr`, labels in rows 2–4. Those proportions put each label on its thread, so keep them tied to the drawing's height.
- **Phone (up to 700px):** the second drawing, at most 440px wide. The threads run down to three equal columns, with 4.6% side padding and the labels centred below.
- Thread colours: Setup pink, Confrontation blue, Resolution orange. Here a colour is a **part of the novel**. Further down, on the plot board, a colour is a **plotline**. Don't link the two in copy or effects.

### Breakpoints

| Up to | Change |
| --- | --- |
| 860px | Docs sidebar becomes "All topics" |
| 700px | Phone hero |
| 640px | Plot board scrolls sideways (picture at 230% width, starting past the app's sidebar); editor clips are cropped to the text (172% width, −40.5% left) |

### Token mapping

| Design files | Token |
| --- | --- |
| `#fdfcfa` page | `--background` |
| `#1a1917` text, dark band | `--foreground` / `--primary` |
| `#f7f3ec` text on dark | `--primary-foreground` |
| `#6e6962` secondary text | `--muted-foreground` |
| `#3d372e` body text | `--prose` |
| `#e8e3da` lines and frames | `--border` |
| `#f1eadd` beige band | `--secondary` |
| `#f1ece4` selected docs row | `--sidebar-accent` |
| `#fffcf6` cards | `--card` |
| `#c0562f`, `#b0573c` terracotta | `--brand` |
| `#00a3ff` `#ff69b4` `#faa916` `#f04a4a` | `--plot-blue` `--plot-pink` `--plot-orange` `--plot-red` |

These have no exact token. Use the nearest and compare, and ask before adding a new one:

| Design files | Where | Nearest |
| --- | --- | --- |
| `#cfc7b8`, `#ddd4c4` | Log in button border, frame on beige | `--status-empty` or `--border`, darker by mixing with `--foreground` |
| `#b34d28` | Link hover | `--brand` |
| `#5f5a52` | Initials on beige | `--muted-foreground` (check contrast on beige) |
| `#b8b1a5`, `#3a3833` | Footer link and line on the dark band | `--primary-foreground` with opacity |

The dark band stays dark in both themes, so don't use `--foreground` for it once dark theme exists.

## Media

| File | Shows |
| --- | --- |
| `hero-tangle-wide.svg`, `hero-tangle-phone.svg` | The hero drawing |
| `logo-light.svg`, `logo-dark.svg` | Logo for light and dark backgrounds. The app has the same in `apps/web/src/assets` |
| `og-image.png` | Share image, 1200×630 |
| `clip-*.mp4` | The clips to ship, H.264, 1280×800, no sound |
| `clip-*.poster.webp` | First frame of each |
| `clip-*.webp` | Animated versions, **used only by the design files. Don't ship them** |
| other `*.webp` | Screenshots of the app |

The clips and screenshots come from the app at commit `3516909`, with a made-up novel, *The Saltmarsh Light*. When the interface changes, retake them.

## Content

- `content/en/home.yaml`: all home page copy, in order.
- `content/en/docs/*.md`: one file per guide, with the fields the spec's schema expects. Pictures and clips use normal Markdown image syntax, with the caption as the title.
- The docs home has no file: its title is "How to use Nudo", its intro "Short guides with a picture or a clip for every step.", and the rest is in `pages/docs-index.html`.
- Two comments marked `Drawn in HTML` point to placeholders to build as components.

## Files in this bundle

- `README.md`: this file, the contract for how it looks.
- `pages/`: 12 pages.
- `screenshots/`: 24 captures.
- `media/`: pictures, clips, drawings, logos.
- `content/en/`: the copy.
