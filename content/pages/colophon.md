---
title: Colophon
summary: How this site is set, built and published.
---

## Type

Body text is set in whatever old-style serif the reading device already has —
Iowan Old Style, Palatino, Charter, Georgia, in that order of preference. Nothing
is downloaded, so the first paragraph is readable before the first request
finishes. Metadata, dates and code are set in the system monospace.

The measure is capped at 66 characters and the leading is tuned to it. The
reasoning is in [Measure, and the space between](/longhand-blog/posts/measure-and-the-space-between/).

## Build

Markdown files in `content/` go through a generator in this repository: about two
hundred lines across `build.mjs`, `lib/markdown.mjs` and `lib/templates.mjs`, with
no dependencies. The output is static HTML in `_site/`.

Locally:

```sh
node build.mjs --serve
```

## Publishing

Every push to `main` runs the build on a hosted runner and deploys the result.
Pull requests run the same build plus a check pass that validates front matter,
slugs and internal links. There is no manual deploy path.

## Colour

Two palettes, chosen by the operating system. Warm off-white and near-black by
day; a soft charcoal by night, never pure black — pure black against light text
smears on OLED panels while you scroll.
