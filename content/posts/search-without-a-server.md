---
title: Search without a server
date: 2026-03-05
summary: A 40 kB JSON file and eighty lines of JavaScript beat a hosted search service for a site this size, and they never go down.
tags: [tools, javascript, search]
cover: /assets/images/shelf.jpg
coverAlt: Library shelves packed with coloured hardback spines
coverCredit: Photograph by Jonathan Simcoe, CC0
---

Search is the feature people assume needs a backend. For a personal site it does
not, and the version that does not need one is both faster and impossible to
break with a billing failure.

The whole thing is a file the build writes at the end of its run:

```js
posts.map((post) => ({
  title: post.title,
  url: post.url,
  tags: post.tags,
  summary: post.summary,
  text: post.text.slice(0, 1800)
}))
```

That is `search.json`. Forty kilobytes for this site, fetched once when you open
the search box for the first time and cached from then on. Every query after that
runs against an array in memory, which is to say instantly.

## Ranking, such as it is

Matching is a substring test with four tiers: a hit in the title outranks a hit in
the tags, which outranks the summary, which outranks the body. Ties break towards
the newer piece.

That is not an algorithm anyone would publish, and for a corpus of five posts it
is indistinguishable from a good one. The failure mode of real search — a wall of
plausible results in no useful order — needs a hundred documents before it turns
up. Write a hundred posts first, then worry.

## The part worth the effort

Not the matching. The keyboard.

- `/` or `Ctrl`-`K` opens the box from anywhere, unless you are typing in a field.
- `↑` and `↓` move through results without leaving the input.
- `Enter` opens the highlighted one; `Esc` closes and returns focus where it was.

That is maybe fifteen lines, and it is the difference between a search box people
use and a search box people look at. The other detail: results show the matched
phrase in context with the query marked, not the first line of the post. Seeing
*why* something matched is most of what makes a result list readable.

## Where this stops working

Around a few hundred documents the index gets big enough that you want to trim the
text, and once you trim the text substring matching starts missing things. At that
point the answer is a prebuilt inverted index — still static, still a file, just a
cleverer one. The point at which you need a running service is much further away
than anyone selling one would like you to think.
