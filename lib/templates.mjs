// Page shells. Every template returns a complete document string.
// Paths are site-relative ("/archive/"); `u()` prefixes them with site.base so
// the same output works at a domain root or under a project subpath.

import { escapeHtml } from './markdown.mjs';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export function formatDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

export function shortDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return `${String(day).padStart(2, '0')}.${String(month).padStart(2, '0')}.${String(year).slice(2)}`;
}

const u = (site, path) => `${site.base || ''}${path}`;

const NAV = [
  { href: '/', label: 'Writing' },
  { href: '/archive/', label: 'Archive' },
  { href: '/about/', label: 'About' },
  { href: '/feed.xml', label: 'Feed' }
];

function head({ site, title, description, path }) {
  const full = title === site.title ? site.title : `${title} — ${site.title}`;
  const summary = escapeHtml(description || site.description);

  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(full)}</title>
<meta name="description" content="${summary}">
<meta name="color-scheme" content="light dark">
<meta property="og:title" content="${escapeHtml(full)}">
<meta property="og:description" content="${summary}">
<meta property="og:type" content="${path.startsWith('/posts/') ? 'article' : 'website'}">
<link rel="canonical" href="${site.url}${path}">
<link rel="alternate" type="application/rss+xml" title="${escapeHtml(site.title)}" href="${u(site, '/feed.xml')}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23111'/%3E%3Ctext x='16' y='24' font-size='22' font-family='Georgia,serif' fill='%23faf8f4' text-anchor='middle'%3EL%3C/text%3E%3C/svg%3E">
<link rel="stylesheet" href="${u(site, '/assets/style.css')}">`;
}

function nav(site, path) {
  return NAV.map((item) => {
    const active = item.href === path || (item.href !== '/' && path.startsWith(item.href));
    return `<a href="${u(site, item.href)}"${active ? ' aria-current="page"' : ''}>${item.label}</a>`;
  }).join('');
}

function shell({ site, title, description, path, main }) {
  return `<!doctype html>
<html lang="en">
${head({ site, title, description, path })}
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="masthead">
  <a class="wordmark" href="${u(site, '/')}">${escapeHtml(site.title)}</a>
  <nav class="nav" aria-label="Primary">${nav(site, path)}</nav>
</header>
<main id="main">
${main}
</main>
<footer class="colophon">
  <p>${escapeHtml(site.footer)}</p>
  <p class="colophon__meta">
    <a href="${u(site, '/feed.xml')}">RSS</a> ·
    <a href="${u(site, '/colophon/')}">Colophon</a> ·
    <a href="${site.repo}">Source</a>
  </p>
</footer>
</body>
</html>
`;
}

function tagList(tags) {
  if (!tags || !tags.length) return '';
  return `<ul class="tags">${tags.map((tag) => `<li>${escapeHtml(tag)}</li>`).join('')}</ul>`;
}

export function home({ site, posts }) {
  const [latest, ...rest] = posts;

  const featured = `<article class="lede">
  <p class="lede__meta"><time datetime="${latest.date}">${formatDate(latest.date)}</time> · ${latest.minutes} min</p>
  <h2><a href="${u(site, latest.url)}">${escapeHtml(latest.title)}</a></h2>
  <p class="lede__summary">${escapeHtml(latest.summary)}</p>
  <p class="more"><a href="${u(site, latest.url)}">Read it</a></p>
</article>`;

  const list = rest
    .map(
      (post) => `  <li>
    <a class="entry" href="${u(site, post.url)}">
      <time datetime="${post.date}">${shortDate(post.date)}</time>
      <span class="entry__title">${escapeHtml(post.title)}</span>
      <span class="entry__summary">${escapeHtml(post.summary)}</span>
    </a>
  </li>`
    )
    .join('\n');

  return shell({
    site,
    title: site.title,
    description: site.description,
    path: '/',
    main: `<section class="intro">
  <p>${escapeHtml(site.intro)}</p>
</section>

${featured}

<h2 class="rule">Earlier</h2>
<ul class="entries">
${list}
</ul>`
  });
}

export function postPage({ site, post, prev, next }) {
  const pager = [
    prev
      ? `<a class="pager__item" href="${u(site, prev.url)}"><span>Previous</span>${escapeHtml(prev.title)}</a>`
      : '<span></span>',
    next
      ? `<a class="pager__item pager__item--next" href="${u(site, next.url)}"><span>Next</span>${escapeHtml(next.title)}</a>`
      : '<span></span>'
  ].join('');

  return shell({
    site,
    title: post.title,
    description: post.summary,
    path: post.url,
    main: `<article class="post">
  <header class="post__head">
    <p class="post__meta"><time datetime="${post.date}">${formatDate(post.date)}</time> · ${post.minutes} min read</p>
    <h1>${escapeHtml(post.title)}</h1>
    <p class="post__standfirst">${escapeHtml(post.summary)}</p>
    ${tagList(post.tags)}
  </header>
  <div class="prose">
${post.html}
  </div>
</article>
<nav class="pager" aria-label="More writing">${pager}</nav>`
  });
}

export function archivePage({ site, posts }) {
  const years = [...new Set(posts.map((post) => post.date.slice(0, 4)))];

  const groups = years
    .map((year) => {
      const items = posts
        .filter((post) => post.date.startsWith(year))
        .map(
          (post) => `    <li>
      <a class="entry" href="${u(site, post.url)}">
        <time datetime="${post.date}">${shortDate(post.date)}</time>
        <span class="entry__title">${escapeHtml(post.title)}</span>
      </a>
    </li>`
        )
        .join('\n');

      return `<section class="year">
  <h2 class="rule">${year}</h2>
  <ul class="entries">
${items}
  </ul>
</section>`;
    })
    .join('\n');

  return shell({
    site,
    title: 'Archive',
    description: `Everything published on ${site.title}, newest first.`,
    path: '/archive/',
    main: `<header class="page__head">
  <h1>Archive</h1>
  <p>${posts.length} pieces, newest first.</p>
</header>
${groups}`
  });
}

export function standalonePage({ site, page }) {
  return shell({
    site,
    title: page.title,
    description: page.summary,
    path: page.url,
    main: `<article class="post">
  <header class="post__head">
    <h1>${escapeHtml(page.title)}</h1>
  </header>
  <div class="prose">
${page.html}
  </div>
</article>`
  });
}

export function notFoundPage({ site }) {
  return shell({
    site,
    title: 'Not here',
    description: 'That page does not exist.',
    path: '/404.html',
    main: `<header class="page__head">
  <h1>Not here</h1>
  <p>The page you asked for has moved, or never existed. The <a href="${u(site, '/archive/')}">archive</a> has everything that does.</p>
</header>`
  });
}

export function feed({ site, posts }) {
  const items = posts
    .map(
      (post) => `  <item>
    <title>${escapeHtml(post.title)}</title>
    <link>${site.url}${post.url}</link>
    <guid isPermaLink="true">${site.url}${post.url}</guid>
    <pubDate>${new Date(`${post.date}T09:00:00Z`).toUTCString()}</pubDate>
    <description>${escapeHtml(post.summary)}</description>
  </item>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${escapeHtml(site.title)}</title>
  <link>${site.url}/</link>
  <description>${escapeHtml(site.description)}</description>
  <language>en</language>
  <atom:link href="${site.url}/feed.xml" rel="self" type="application/rss+xml"/>
${items}
</channel>
</rss>
`;
}

export function sitemap({ site, urls }) {
  const entries = urls.map((path) => `  <url><loc>${site.url}${path}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}
