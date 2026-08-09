---
title: A blog in two hundred lines
date: 2026-07-28
summary: What is left of a static site generator once you remove everything you were never going to use.
tags: [tools, javascript]
cover: /assets/images/typewriter.jpg
coverAlt: A vintage black typewriter with a sheet of paper in the roller, photographed from above on white
coverCredit: Photograph by Florian Klauer, CC0
---

I have rebuilt this site four times. Twice on a framework, once on a generator with
a plugin ecosystem, and now on a single file called `build.mjs` that I can read from
top to bottom while the kettle boils.

The first three versions all failed the same way. Not dramatically — nothing broke.
They failed by asking for maintenance I did not want to give. A minor release
changed the config format. A plugin stopped being maintained. A build that took
four seconds started taking forty because a dependency decided to be helpful.

## What the script actually does

Four things, in order:

1. Read every file in `content/posts`, split the front matter from the body.
2. Turn the body into HTML.
3. Pour the result into a template function.
4. Write it to `_site` and copy the stylesheet.

That is the whole program. The markdown parser handles headings, paragraphs, lists,
quotes, fenced code, rules, links, emphasis and inline code. It does not handle
tables, footnotes or reference links, because I do not write those. When I do, I
will add thirty lines and move on.

```js
const posts = files
  .map(readPost)
  .sort((a, b) => b.date.localeCompare(a.date));
```

Dates as `YYYY-MM-DD` strings sort correctly with a plain string comparison. No date
library, no timezone argument at eleven at night.

## The part that surprised me

I expected to miss the ecosystem. Syntax highlighting, image pipelines, incremental
builds. In practice the site is forty-odd files and builds in under a hundred
milliseconds, so incremental anything is beside the point. Highlighting turned out
to be a stylesheet decision rather than a build decision: monospace, a soft
background, and a left rule reads well enough for the three snippets a month I post.

What I did not expect: the constraint improved the writing. When adding a feature
means writing the feature, you ask whether the piece needs it. Usually the answer is
that the piece needs a better second paragraph.

## When this is a bad idea

If you have contributors, a client, or a hundred pages with real editorial
requirements, use a real generator. The cost of a bespoke build is that you are the
documentation. For one person and four posts a year, that cost is roughly zero, and
the thing you get back is a site that will still build in five years without a
single `npm install`.
