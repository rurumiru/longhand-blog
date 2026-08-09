---
title: The workflow that ships itself
date: 2026-05-30
summary: One runner, two jobs, and no deploy step I have to remember. Notes from moving this site onto a CI pipeline.
tags: [ci, github, deployment]
cover: /assets/images/press.jpg
coverAlt: The inking mechanism of a modern printing press over a stack of paper
coverCredit: Photograph by André Robillard, CC0
---

For a year I published this site by running a build and dragging a folder. It
worked, which is the problem — it worked well enough that I never fixed it, and
twice I published a draft that was still a draft.

Now a runner does it. Push to `main`, and about forty seconds later the site is
live. There is no other way to publish, which is the point: the manual path is
gone, so it cannot be taken in a hurry.

## The shape of it

Two jobs. The first builds and hands the output to the artifact store; the second
takes the artifact and deploys it. They are separate because deployment needs
permissions the build has no business holding.

```yaml
permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true
```

Three lines of `permissions` replace the personal access token I used to keep in a
file called `secrets.txt`, which I would like to formally apologise for. The
`concurrency` block matters more than it looks: without it, two pushes a minute
apart race, and the older build sometimes wins.

## Checks that are worth their runtime

The build itself is the first test — if the markdown is malformed the script
throws and nothing ships. On top of that there is a `--check` pass that runs on
every pull request and fails on:

- a post missing `title`, `date` or `summary`
- a date that is not `YYYY-MM-DD`
- two posts producing the same slug
- an internal link pointing at a page the build did not generate

The dead-link check has caught four mistakes so far, all of them mine, all of them
a trailing slash. It takes eleven milliseconds. Cheap checks that fail loudly are
worth more than thorough ones you turn off.

## What I would tell myself a year ago

Pin the actions to a major version and read the release notes when you bump them.
Keep the build runnable on your own machine with the same command CI uses —
`node build.mjs` locally, `node build.mjs` in the workflow — so a green run means
something. And put the deploy behind the same door as everything else: if
publishing is easier than opening a pull request, publishing is what you will do
at midnight.
