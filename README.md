# Longhand

A writing blog and the generator that builds it. Markdown in, static HTML out, with
client-side search, tag pages, per-post tables of contents and a light/dark theme —
and **no dependencies**: `package.json` has no `dependencies` block at all.

**Live:** https://rurumiru.github.io/longhand-blog/

## Commands

```sh
node build.mjs            # build into _site/
node build.mjs --check    # build, then validate front matter, covers and links
node build.mjs --serve    # build, watch content/, serve on http://localhost:4000
```

Or through npm: `npm run build`, `npm run check`, `npm run dev`. Node 18 or newer.

## What the generator produces

| Output | Notes |
| --- | --- |
| `/` | Featured latest post with its cover, two cards, a dated list of the rest, and a topic strip |
| `/posts/<slug>/` | Cover figure, sticky table of contents built from the `##` headings, reading-progress rail, tags, related posts and prev/next |
| `/archive/` | Every post grouped by year, with client-side filtering by topic |
| `/tags/<tag>/` | One page per topic, generated from the tags actually used |
| `/search.json` | Search index — title, summary, tags and the first 1,800 characters of body text |
| `/feed.xml`, `/sitemap.xml`, `/404.html` | The usual furniture, with categories in the feed |

## Features in the page

- **Search** — `/` or `Ctrl`-`K` from anywhere. Results rank title over tags over
  summary over body, show the matched phrase in context with the query marked, and
  are navigable with `↑` `↓` `Enter` `Esc`. The index is fetched once, on first open.
- **Theme** — follows the system by default; the toggle overrides it and persists.
  Applied before first paint by an inline script, so no page ever flashes.
- **Table of contents** — sticky beside the article on wide screens, inline above it
  on narrow ones, with the current section marked by an `IntersectionObserver`.
- **Copy buttons** on every code block, with a `document.execCommand` fallback.
- **Reading progress** measured against the article, not the document.

## Continuous delivery

Two workflows publish the site, and there is no manual deploy path.

| Workflow | Trigger | What it does |
| --- | --- | --- |
| `.github/workflows/deploy.yml` | push to `main`, manual dispatch | Builds with `--check`, writes a size report to the run summary, uploads the Pages artifact and deploys it |
| `.github/workflows/check.yml` | pull requests, manual dispatch | Same build on Node 20, 22 and 24, plus a grep for unfinished `TKTK` markers |

The deploy job holds `pages: write` and `id-token: write`; the build job runs
read-only. A `concurrency: pages` group stops two quick pushes racing each other.

## Writing a post

Drop a markdown file into `content/posts/`. The filename becomes the slug.

```markdown
---
title: Search without a server
date: 2026-03-05
summary: One line for the index page, the cards and the feed.
tags: [tools, javascript]
cover: /assets/images/shelf.jpg
coverAlt: What the photograph shows, for anyone who cannot see it
coverCredit: Photograph by Jonathan Simcoe, CC0
---

Body text starts here.
```

`title`, `date`, `summary`, `cover` and `coverAlt` are required — `--check` fails the
build without them, and so does CI. It also fails on a cover that is not on disk, a
malformed date, a duplicate slug, a summary over 180 characters, and any internal
link or asset reference that does not resolve.

## How it works

```
build.mjs             collect → render → write, plus --check and --serve
lib/markdown.mjs      front matter, a markdown subset, typographic substitutions
lib/templates.mjs     page shells, RSS and sitemap
content/posts/*.md    the writing
content/pages/*.md    about, colophon
assets/style.css      the whole design
assets/site.js        theme, search, contents, progress, copy buttons, filters
assets/images/        five CC0 photographs — see CREDITS.md
_site/                build output, not committed
```

The markdown subset covers headings, paragraphs, lists, blockquotes, fenced code,
rules, links, images, lone-image figures, emphasis and inline code, and it curls
quotes, turns `--` into an em dash and `...` into an ellipsis. Code spans are parked
behind a sentinel before any other rule runs, so `**` inside backticks stays literal.
Tables and footnotes are deliberately absent.

Every page is built from site-relative paths prefixed with `site.base`, so the same
output works at a domain root or under a project subpath. The dev server mounts the
site at both, which keeps local links honest.

## Design

Newsreader for headings and body, Inter for interface text, JetBrains Mono for code
and the small labels. The measure is capped at 68 characters, the first line of every
post is set in small caps, and the dark palette is a warm charcoal rather than black
so light text does not smear on OLED while scrolling.

## Licence

MIT for the code. Posts are the author's. Photographs are CC0 — see [CREDITS.md](CREDITS.md).
