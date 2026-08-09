#!/usr/bin/env node
// Longhand — static site generator.
//
//   node build.mjs            build into _site/
//   node build.mjs --check    build, then validate front matter, covers and links
//   node build.mjs --serve    build, watch for changes, serve on http://localhost:4000
//
// No dependencies. Node 18+.

import { readdir, readFile, writeFile, mkdir, rm, cp, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { watch, createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  markdown, parseFrontMatter, readingTime, slugify, headingsFrom, plain
} from './lib/markdown.mjs';
import {
  home, postPage, archivePage, tagPage, standalonePage, notFoundPage, feed, sitemap
} from './lib/templates.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, '_site');
const flags = new Set(process.argv.slice(2));

const REQUIRED_POST_FIELDS = ['title', 'date', 'summary', 'cover'];

async function readCollection(dir) {
  let names;
  try {
    names = await readdir(dir);
  } catch {
    return [];
  }

  const files = names.filter((name) => name.endsWith('.md')).sort();

  return Promise.all(
    files.map(async (name) => {
      const source = await readFile(join(dir, name), 'utf8');
      const { data, body } = parseFrontMatter(source);
      return { file: name, slug: data.slug || slugify(name.replace(/\.md$/, '')), data, body };
    })
  );
}

function tagIndex(posts) {
  const counts = new Map();
  for (const post of posts) {
    for (const tag of post.tags) counts.set(tag, (counts.get(tag) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, slug: name.replace(/\s+/g, '-'), count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

// Two posts are related when they share tags; ties break towards the newer one.
function relatedTo(post, posts, limit = 2) {
  return posts
    .filter((other) => other.slug !== post.slug)
    .map((other) => ({
      post: other,
      score: other.tags.filter((tag) => post.tags.includes(tag)).length
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || b.post.date.localeCompare(a.post.date))
    .slice(0, limit)
    .map((entry) => entry.post);
}

async function collect() {
  const site = JSON.parse(await readFile(join(ROOT, 'site.json'), 'utf8'));

  const rawPosts = await readCollection(join(ROOT, 'content', 'posts'));
  const rawPages = await readCollection(join(ROOT, 'content', 'pages'));

  const posts = rawPosts
    .map((entry) => {
      const html = markdown(entry.body);
      const { words, minutes } = readingTime(entry.body);
      return {
        ...entry.data,
        slug: entry.slug,
        url: `/posts/${entry.slug}/`,
        file: entry.file,
        tags: entry.data.tags || [],
        cover: entry.data.cover || '/assets/images/typewriter.jpg',
        words,
        minutes,
        html,
        headings: headingsFrom(html),
        text: plain(html)
      };
    })
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const pages = rawPages.map((entry) => ({
    ...entry.data,
    slug: entry.slug,
    url: `/${entry.slug}/`,
    file: entry.file,
    html: markdown(entry.body)
  }));

  return { site, posts, pages, tags: tagIndex(posts) };
}

async function write(path, contents) {
  const target = join(OUT, path);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, contents, 'utf8');
  return path;
}

async function build() {
  const started = Date.now();
  const { site, posts, pages, tags } = await collect();

  if (!posts.length) throw new Error('No posts found in content/posts');

  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });

  const written = [];
  written.push(await write('index.html', home({ site, posts, tags })));

  for (const [index, post] of posts.entries()) {
    written.push(
      await write(
        `posts/${post.slug}/index.html`,
        postPage({
          site,
          post,
          prev: posts[index + 1],
          next: posts[index - 1],
          related: relatedTo(post, posts)
        })
      )
    );
  }

  for (const page of pages) {
    written.push(await write(`${page.slug}/index.html`, standalonePage({ site, page })));
  }

  for (const tag of tags) {
    written.push(
      await write(
        `tags/${tag.slug}/index.html`,
        tagPage({ site, tag, posts: posts.filter((post) => post.tags.includes(tag.name)) })
      )
    );
  }

  written.push(await write('archive/index.html', archivePage({ site, posts, tags })));
  written.push(await write('404.html', notFoundPage({ site })));
  written.push(await write('feed.xml', feed({ site, posts })));
  written.push(
    await write(
      'sitemap.xml',
      sitemap({
        site,
        urls: [
          '/', '/archive/',
          ...pages.map((page) => page.url),
          ...tags.map((tag) => `/tags/${tag.slug}/`),
          ...posts.map((post) => post.url)
        ]
      })
    )
  );

  // Search index: enough text to match on, small enough to fetch once.
  written.push(
    await write(
      'search.json',
      JSON.stringify(
        posts.map((post) => ({
          title: post.title,
          url: post.url,
          date: post.date,
          summary: post.summary,
          tags: post.tags,
          minutes: post.minutes,
          text: post.text.slice(0, 1800)
        }))
      )
    )
  );

  await cp(join(ROOT, 'assets'), join(OUT, 'assets'), { recursive: true });

  console.log(
    `built ${posts.length} posts, ${pages.length} pages and ${tags.length} tags -> _site (${Date.now() - started} ms)`
  );
  return { site, posts, pages, tags, written };
}

async function check({ site, posts, pages, written }) {
  const problems = [];
  const seen = new Map();

  for (const post of posts) {
    for (const field of REQUIRED_POST_FIELDS) {
      if (!post[field]) problems.push(`${post.file}: missing "${field}" in front matter`);
    }
    if (post.date && !/^\d{4}-\d{2}-\d{2}$/.test(post.date)) {
      problems.push(`${post.file}: date "${post.date}" is not YYYY-MM-DD`);
    }
    if (post.summary && post.summary.length > 180) {
      problems.push(`${post.file}: summary is ${post.summary.length} characters, keep it under 180`);
    }
    if (post.cover && !existsSync(join(ROOT, post.cover.replace(/^\//, '')))) {
      problems.push(`${post.file}: cover ${post.cover} is not on disk`);
    }
    if (post.cover && !post.coverAlt) {
      problems.push(`${post.file}: cover needs a "coverAlt" description`);
    }
    if (seen.has(post.slug)) problems.push(`${post.file}: slug "${post.slug}" collides with ${seen.get(post.slug)}`);
    seen.set(post.slug, post.file);
  }

  for (const page of pages) {
    if (!page.title) problems.push(`${page.file}: missing "title" in front matter`);
  }

  // Every internal link must resolve to something we actually generated.
  const routes = new Set(written.map((path) => `/${path}`.replace(/index\.html$/, '')));
  for (const name of ['/assets/style.css', '/assets/site.js']) routes.add(name);
  for (const asset of await readdir(join(ROOT, 'assets', 'images'))) routes.add(`/assets/images/${asset}`);

  const base = site.base || '';
  for (const path of written.filter((name) => name.endsWith('.html'))) {
    const html = await readFile(join(OUT, path), 'utf8');
    for (const match of html.matchAll(/(?:href|src)="(\/[^"#]*)"/g)) {
      const href = base && match[1].startsWith(base) ? match[1].slice(base.length) || '/' : match[1];
      if (!routes.has(href) && !routes.has(`${href}/`)) {
        problems.push(`${path}: dead internal reference ${href}`);
      }
    }
  }

  if (problems.length) {
    console.error(`\ncheck failed with ${problems.length} problem(s):`);
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exitCode = 1;
    return;
  }

  console.log('check passed: front matter, covers, slugs and internal links are sound');
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

async function serve(port = 4000, base = '') {
  let building = null;
  let timer = null;

  const rebuild = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      building = build().catch((error) => console.error('build failed:', error.message));
    }, 80);
  };

  for (const dir of ['content', 'assets', 'lib']) {
    watch(join(ROOT, dir), { recursive: true }, rebuild);
  }
  watch(join(ROOT, 'site.json'), rebuild);

  createServer(async (req, res) => {
    if (building) await building;

    let path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    // Locally the site answers at the root as well as at its production base.
    if (base && path.startsWith(base)) path = path.slice(base.length) || '/';
    if (path.endsWith('/')) path += 'index.html';

    const file = resolve(OUT, `.${path}`);
    if (!file.startsWith(OUT)) {
      res.writeHead(403).end('Forbidden');
      return;
    }

    try {
      const info = await stat(file);
      if (info.isDirectory()) {
        res.writeHead(302, { location: `${path}/` }).end();
        return;
      }
      res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
      createReadStream(file).pipe(res);
    } catch {
      res.writeHead(404, { 'content-type': MIME['.html'] });
      createReadStream(join(OUT, '404.html')).pipe(res);
    }
  }).listen(port, () => {
    console.log(`serving _site on http://localhost:${port} — watching for changes`);
  });
}

const result = await build();

if (flags.has('--check')) await check(result);
if (flags.has('--serve')) await serve(Number(process.env.PORT) || 4000, result.site.base || '');
