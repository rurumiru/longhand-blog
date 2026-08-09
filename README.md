# Longhand

A small writing blog and the generator that builds it. Markdown in, static HTML out,
**no dependencies** — `package.json` has no `dependencies` block at all. The whole
generator is about 400 lines across three files.

**Live:** https://rurumiru.github.io/longhand-blog/

## Commands

```sh
node build.mjs            # build into _site/
node build.mjs --check    # build, then validate front matter and internal links
node build.mjs --serve    # build, watch content/, serve on http://localhost:4000
```

Or through npm: `npm run build`, `npm run check`, `npm run dev`. Node 18 or newer.

## Continuous delivery

Two workflows do the publishing, and there is no manual deploy path.

| Workflow | Trigger | What it does |
| --- | --- | --- |
| `.github/workflows/deploy.yml` | push to `main`, manual dispatch | Builds with `--check`, writes a size report to the run summary, uploads the Pages artifact and deploys it |
| `.github/workflows/check.yml` | pull requests, manual dispatch | Same build on Node 20, 22 and 24, plus a grep for unfinished `TKTK` markers |

The deploy job takes `pages: write` and `id-token: write`; the build job runs with
read-only permissions. A `concurrency: pages` group means two quick pushes cannot
race each other to the deployment.

## Writing a post

Drop a markdown file into `content/posts/`. The filename becomes the slug.

```markdown
---
title: A blog in two hundred lines
date: 2026-07-28
summary: One line for the index page and the feed.
tags: [tools, javascript]
---

Body text starts here.
```

`title`, `date` and `summary` are required — `--check` fails the build without them,
and so does CI. Files in `content/pages/` become standalone pages such as
`/about/`; `site.json` holds the title, description, base path and footer line.

## How it works

```
build.mjs             collect → render → write, plus --check and --serve
lib/markdown.mjs      front matter parser and a markdown subset
lib/templates.mjs     page shells, RSS and sitemap
content/posts/*.md    the writing
assets/style.css      the whole design
_site/                build output, not committed
```

The markdown subset covers headings, paragraphs, ordered and unordered lists,
blockquotes, fenced code, rules, links, images, emphasis and inline code. Code spans
are parked behind a sentinel before emphasis rules run, so `**` inside backticks
stays literal. Tables and footnotes are deliberately absent.

Every page is built from site-relative paths and prefixed with `site.base`, so the
same output works at a domain root or under a project subpath. The dev server mounts
the site at both, which keeps local links honest.

## Design

System serif for body text — Iowan Old Style, Palatino, Charter, Georgia in that
order — with the system monospace for dates, tags and code. Nothing is downloaded,
so text is readable on the first paint. The measure is capped at 66 characters and
leading is tuned to it. Light and dark palettes follow the OS; the dark background is
charcoal rather than black, which stops light text smearing on OLED while scrolling.

## Licence

MIT for the code. The posts are the author's.
