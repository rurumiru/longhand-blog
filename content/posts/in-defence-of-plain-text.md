---
title: In defence of plain text
date: 2026-04-21
summary: Notes are only useful if you can still open them. Everything else about a note-taking system is negotiable.
tags: [writing, tools]
cover: /assets/images/pen.jpg
coverAlt: A fountain pen nib resting on a line of handwriting in a notebook
coverCredit: Photograph by Aaron Burden, CC0
---

I have lost notes to three applications. One shut down with ninety days' warning,
one changed its pricing in a way I was not willing to follow, and one is still
running perfectly well but exports to a format nothing else reads. In each case
the notes were fine. I just could not get at them.

Plain text has one property that no feature list beats: in twenty years it will
still open. Everything I write now goes into `.md` files in a folder that is
backed up in two places, and the tools I use to read and edit those files are
interchangeable by design.

## What you give up

Being honest about this matters, because plain text advocacy tends to skip it.

- No backlinks unless you build them, and building them is a real project.
- No sync conflict resolution beyond what your file syncing gives you.
- Search is only as good as your search tool, which on most machines means
  learning `grep` or installing something that indexes.
- Images are files next to files. This gets old.

## What you get

A folder. That is the whole answer, and it is a better answer than it sounds.
Because notes are files, every tool that works on files works on notes: version
control, `diff`, scripts, backups, the editor I already have open. When I wanted
this site to publish from my notes, the integration work was `readdir`.

The other thing you get is durability of habit. There is no app to open, no
account to be logged out of, no sync spinner to wait on. There is a file, and it
opens instantly, and that difference in friction is the difference between a
system I use and one I intended to use.

## The setup, briefly

One folder, dated filenames, front matter at the top for anything structured. A
`daily/` directory for the things that expire and a `notes/` directory for the
things that do not. Once a month I read through `daily/`, move anything with a
second life into `notes/`, and delete the rest without ceremony.

That last step is the one people skip. A note system that only grows becomes an
archive, and an archive is a place things go rather than a place you look.
