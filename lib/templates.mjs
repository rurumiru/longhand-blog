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
  { href: '/about/', label: 'About' }
];

const ICONS = {
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>',
  sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.8A8.6 8.6 0 0 1 9.2 3.5a8.6 8.6 0 1 0 11.3 11.3z"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m0 0l-6-6m6 6l-6 6"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};

function head({ site, title, description, path, image }) {
  const full = title === site.title ? `${site.title} — ${site.tagline}` : `${title} — ${site.title}`;
  const summary = escapeHtml(description || site.description);
  // site.url already carries the base path, so site-relative paths append directly.
  const card = `${site.url}${image || '/assets/images/typewriter.jpg'}`;

  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(full)}</title>
<meta name="description" content="${summary}">
<meta name="color-scheme" content="light dark">
<meta property="og:title" content="${escapeHtml(full)}">
<meta property="og:description" content="${summary}">
<meta property="og:type" content="${path.startsWith('/posts/') ? 'article' : 'website'}">
<meta property="og:image" content="${card}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${site.url}${path}">
<link rel="alternate" type="application/rss+xml" title="${escapeHtml(site.title)}" href="${u(site, '/feed.xml')}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%23141210'/%3E%3Ctext x='16' y='24' font-size='21' font-family='Georgia,serif' fill='%23f4f1ea' text-anchor='middle'%3EL%3C/text%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,300;0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,300;1,6..72,400&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${u(site, '/assets/style.css')}">
<script>
  // Theme before first paint, so the page never flashes the wrong one.
  (function () {
    try {
      var saved = localStorage.getItem('longhand.theme');
      if (saved === 'light' || saved === 'dark') document.documentElement.dataset.theme = saved;
    } catch (e) {}
  })();
</script>`;
}

function nav(site, path) {
  return NAV.map((item) => {
    const active = item.href === path || (item.href !== '/' && path.startsWith(item.href));
    return `<a href="${u(site, item.href)}"${active ? ' aria-current="page"' : ''}>${item.label}</a>`;
  }).join('');
}

function shell({ site, title, description, path, main, image, bodyClass = '' }) {
  return `<!doctype html>
<html lang="en">
<head>
${head({ site, title, description, path, image })}
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
<a class="skip" href="#main">Skip to content</a>
<div class="progress" aria-hidden="true"><i id="progress"></i></div>

<header class="masthead">
  <div class="masthead__inner">
    <a class="wordmark" href="${u(site, '/')}">
      <span class="wordmark__name">${escapeHtml(site.title)}</span>
      <span class="wordmark__tag">${escapeHtml(site.tagline)}</span>
    </a>
    <nav class="nav" aria-label="Primary">${nav(site, path)}</nav>
    <div class="masthead__tools">
      <button class="tool" type="button" id="search-open" aria-label="Search the site (press /)">
        ${ICONS.search}<span>Search</span><kbd>/</kbd>
      </button>
      <button class="tool tool--icon" type="button" id="theme-toggle" aria-label="Switch theme">
        <span class="tool__sun">${ICONS.sun}</span><span class="tool__moon">${ICONS.moon}</span>
      </button>
    </div>
  </div>
</header>

<main id="main">
${main}
</main>

<footer class="colophon">
  <div class="colophon__inner">
    <div>
      <p class="colophon__mark">${escapeHtml(site.title)}</p>
      <p>${escapeHtml(site.footer)}</p>
    </div>
    <nav aria-label="Footer">
      <h2>Read</h2>
      <a href="${u(site, '/')}">Writing</a>
      <a href="${u(site, '/archive/')}">Archive</a>
      <a href="${u(site, '/feed.xml')}">RSS feed</a>
    </nav>
    <nav aria-label="Footer, about">
      <h2>This site</h2>
      <a href="${u(site, '/about/')}">About</a>
      <a href="${u(site, '/colophon/')}">Colophon</a>
      <a href="${site.repo}">Source</a>
    </nav>
  </div>
</footer>

<div class="search" id="search" hidden>
  <div class="search__panel" role="dialog" aria-modal="true" aria-label="Search">
    <div class="search__bar">
      ${ICONS.search}
      <input type="search" id="search-input" placeholder="Search posts, tags and text" autocomplete="off" spellcheck="false">
      <button class="tool tool--icon" type="button" id="search-close" aria-label="Close search">${ICONS.close}</button>
    </div>
    <div class="search__results" id="search-results"></div>
    <p class="search__hint"><kbd>↑</kbd><kbd>↓</kbd> to move · <kbd>Enter</kbd> to open · <kbd>Esc</kbd> to close</p>
  </div>
</div>

<script>window.SITE_BASE = ${JSON.stringify(site.base || '')};</script>
<script src="${u(site, '/assets/site.js')}" defer></script>
</body>
</html>
`;
}

function tagLinks(site, tags) {
  if (!tags || !tags.length) return '';
  return `<ul class="tags">${tags
    .map((tag) => `<li><a href="${u(site, `/tags/${tag.replace(/\s+/g, '-')}/`)}">${escapeHtml(tag)}</a></li>`)
    .join('')}</ul>`;
}

function card(site, post, { wide = false } = {}) {
  return `<article class="card${wide ? ' card--wide' : ''}">
  <a class="card__media" href="${u(site, post.url)}" tabindex="-1" aria-hidden="true">
    <img src="${u(site, post.cover)}" alt="" width="1200" height="675" loading="lazy" decoding="async">
  </a>
  <div class="card__body">
    <p class="meta"><time datetime="${post.date}">${formatDate(post.date)}</time><span>${post.minutes} min</span></p>
    <h3><a href="${u(site, post.url)}">${escapeHtml(post.title)}</a></h3>
    <p class="card__summary">${escapeHtml(post.summary)}</p>
    ${tagLinks(site, post.tags)}
  </div>
</article>`;
}

export function home({ site, posts, tags }) {
  const [latest, second, third, ...rest] = posts;

  const featured = `<section class="featured">
  <div class="featured__text">
    <p class="kicker">Latest</p>
    <h1><a href="${u(site, latest.url)}">${escapeHtml(latest.title)}</a></h1>
    <p class="featured__summary">${escapeHtml(latest.summary)}</p>
    <p class="meta">
      <time datetime="${latest.date}">${formatDate(latest.date)}</time>
      <span>${latest.minutes} min</span>
      <span>${latest.words.toLocaleString('en-GB')} words</span>
    </p>
    <a class="more" href="${u(site, latest.url)}">Read the piece ${ICONS.arrow}</a>
  </div>
  <a class="featured__media" href="${u(site, latest.url)}" tabindex="-1" aria-hidden="true">
    <img src="${u(site, latest.cover)}" alt="" width="1200" height="800" fetchpriority="high" decoding="async">
  </a>
</section>`;

  const grid = [second, third].filter(Boolean).map((post) => card(site, post)).join('\n');

  const list = rest.length
    ? `<h2 class="rule">Earlier</h2>
<ul class="entries">
${rest
  .map(
    (post) => `  <li>
    <a class="entry" href="${u(site, post.url)}">
      <time datetime="${post.date}">${shortDate(post.date)}</time>
      <span class="entry__title">${escapeHtml(post.title)}</span>
      <span class="entry__summary">${escapeHtml(post.summary)}</span>
      <span class="entry__min">${post.minutes} min</span>
    </a>
  </li>`
  )
  .join('\n')}
</ul>`
    : '';

  const topics = `<section class="topics">
  <h2 class="rule">Topics</h2>
  <ul class="chips">
${tags.map((tag) => `    <li><a href="${u(site, `/tags/${tag.slug}/`)}">${escapeHtml(tag.name)} <b>${tag.count}</b></a></li>`).join('\n')}
  </ul>
</section>`;

  return shell({
    site,
    title: site.title,
    description: site.description,
    path: '/',
    image: latest.cover,
    main: `<section class="intro">
  <p>${escapeHtml(site.intro)}</p>
</section>

${featured}

<h2 class="rule">Also here</h2>
<div class="cards">
${grid}
</div>

${list}

${topics}`
  });
}

export function postPage({ site, post, prev, next, related }) {
  const toc = post.headings.length >= 2
    ? `<aside class="toc" aria-label="On this page">
  <p class="toc__title">On this page</p>
  <ol>
${post.headings.map((h) => `    <li><a href="#${h.id}">${escapeHtml(h.text)}</a></li>`).join('\n')}
  </ol>
</aside>`
    : '<aside class="toc" aria-hidden="true"></aside>';

  const pager = `<nav class="pager" aria-label="More writing">
  ${prev ? `<a class="pager__item" href="${u(site, prev.url)}"><span>Previous</span>${escapeHtml(prev.title)}</a>` : '<span></span>'}
  ${next ? `<a class="pager__item pager__item--next" href="${u(site, next.url)}"><span>Next</span>${escapeHtml(next.title)}</a>` : '<span></span>'}
</nav>`;

  const more = related.length
    ? `<section class="related">
  <h2 class="rule">Related</h2>
  <div class="cards">
${related.map((item) => card(site, item)).join('\n')}
  </div>
</section>`
    : '';

  return shell({
    site,
    title: post.title,
    description: post.summary,
    path: post.url,
    image: post.cover,
    bodyClass: 'is-post',
    main: `<article class="post">
  <header class="post__head">
    <p class="meta">
      <a href="${u(site, '/archive/')}">Archive</a>
      <time datetime="${post.date}">${formatDate(post.date)}</time>
      <span>${post.minutes} min read</span>
    </p>
    <h1>${escapeHtml(post.title)}</h1>
    <p class="post__standfirst">${escapeHtml(post.summary)}</p>
    ${tagLinks(site, post.tags)}
  </header>

  <figure class="post__cover">
    <img src="${u(site, post.cover)}" alt="${escapeHtml(post.coverAlt || '')}" width="1200" height="675" fetchpriority="high" decoding="async">
    ${post.coverCredit ? `<figcaption>${escapeHtml(post.coverCredit)}</figcaption>` : ''}
  </figure>

  <div class="post__layout">
    ${toc}
    <div class="prose">
${post.html}
    </div>
  </div>
</article>

${pager}
${more}`
  });
}

export function archivePage({ site, posts, tags }) {
  const years = [...new Set(posts.map((post) => post.date.slice(0, 4)))];

  const groups = years
    .map((year) => {
      const items = posts
        .filter((post) => post.date.startsWith(year))
        .map(
          (post) => `    <li data-tags="${escapeHtml(post.tags.join(' '))}">
      <a class="entry" href="${u(site, post.url)}">
        <time datetime="${post.date}">${shortDate(post.date)}</time>
        <span class="entry__title">${escapeHtml(post.title)}</span>
        <span class="entry__summary">${escapeHtml(post.summary)}</span>
        <span class="entry__min">${post.minutes} min</span>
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
  <p>${posts.length} pieces, newest first. Filter by topic:</p>
  <ul class="chips chips--filter" id="tag-filter">
    <li><button type="button" data-tag="all" aria-pressed="true">Everything <b>${posts.length}</b></button></li>
${tags.map((tag) => `    <li><button type="button" data-tag="${escapeHtml(tag.name)}" aria-pressed="false">${escapeHtml(tag.name)} <b>${tag.count}</b></button></li>`).join('\n')}
  </ul>
</header>
${groups}
<p class="empty" id="archive-empty" hidden>Nothing filed under that topic yet.</p>`
  });
}

export function tagPage({ site, tag, posts }) {
  return shell({
    site,
    title: `${tag.name}`,
    description: `Everything tagged ${tag.name} on ${site.title}.`,
    path: `/tags/${tag.slug}/`,
    main: `<header class="page__head">
  <p class="kicker">Topic</p>
  <h1>${escapeHtml(tag.name)}</h1>
  <p>${posts.length} ${posts.length === 1 ? 'piece' : 'pieces'} · <a href="${u(site, '/archive/')}">back to the archive</a></p>
</header>
<div class="cards">
${posts.map((post) => card(site, post)).join('\n')}
</div>`
  });
}

export function standalonePage({ site, page }) {
  return shell({
    site,
    title: page.title,
    description: page.summary,
    path: page.url,
    bodyClass: 'is-post',
    main: `<article class="post post--plain">
  <header class="post__head">
    <h1>${escapeHtml(page.title)}</h1>
    ${page.summary ? `<p class="post__standfirst">${escapeHtml(page.summary)}</p>` : ''}
  </header>
  <div class="post__layout">
    <aside class="toc" aria-hidden="true"></aside>
    <div class="prose">
${page.html}
    </div>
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
  <p class="kicker">404</p>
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
${post.tags.map((tag) => `    <category>${escapeHtml(tag)}</category>`).join('\n')}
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
