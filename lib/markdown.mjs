// A small markdown subset: headings, paragraphs, lists, quotes, fenced code,
// rules, links, images, figures, emphasis and inline code — plus the typographic
// substitutions a reading site wants (curly quotes, em dashes, ellipses).

const ATTR_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const TEXT_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };

// For attribute values: quotes must go too.
export function escapeHtml(text) {
  return String(text).replace(/[&<>"]/g, (ch) => ATTR_ESCAPES[ch]);
}

// For body text: leave quotes alone so they can be curled.
function escapeText(text) {
  return String(text).replace(/[&<>]/g, (ch) => TEXT_ESCAPES[ch]);
}

export function slugify(text) {
  return String(text)
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

// Front matter: a `---` fenced block of `key: value` pairs at the top of a file.
// Values wrapped in [] become arrays.
export function parseFrontMatter(source) {
  const text = source.replace(/^﻿/, '').replace(/\r\n/g, '\n');
  const match = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!match) return { data: {}, body: text };

  const data = {};
  for (const line of match[1].split('\n')) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue;
    const at = line.indexOf(':');
    if (at === -1) continue;

    const key = line.slice(0, at).trim();
    const value = line.slice(at + 1).trim().replace(/^["']|["']$/g, '');

    if (value.startsWith('[') && value.endsWith(']')) {
      data[key] = value
        .slice(1, -1)
        .split(',')
        .map((item) => item.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean);
    } else {
      data[key] = value;
    }
  }

  return { data, body: text.slice(match[0].length) };
}

function typography(text) {
  return text
    .replace(/(^|[\s(\[—-])"/g, '$1“')
    .replace(/"/g, '”')
    .replace(/(\w)'(\w)/g, '$1’$2')
    .replace(/(^|[\s(\[])'/g, '$1‘')
    .replace(/'/g, '’')
    .replace(/(^|\s)--(\s)/g, '$1—$2')
    .replace(/\.\.\./g, '…');
}

function inline(source) {
  const spans = [];

  // Code spans are parked behind a sentinel so no later rule can reach into them.
  let html = escapeText(source).replace(/`([^`]+)`/g, (_, code) => {
    spans.push(escapeHtml(code));
    return `\u0000${spans.length - 1}\u0000`;
  });

  html = typography(html)
    .replace(
      /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g,
      (_, alt, src, title) =>
        `<img src="${src}" alt="${escapeHtml(alt)}"${title ? ` title="${escapeHtml(title)}"` : ''} loading="lazy" decoding="async">`
    )
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
      const external = /^https?:/.test(href);
      return `<a href="${href}"${external ? ' rel="noopener"' : ''}>${label}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\n]+)\*/g, '$1<em>$2</em>');

  return html.replace(/\u0000(\d+)\u0000/g, (_, index) => `<code>${spans[index]}</code>`);
}

const BULLET = /^\s*[-*+]\s+/;
const NUMBER = /^\s*\d+\.\s+/;

export function markdown(source) {
  const lines = String(source).replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let paragraph = [];
  let i = 0;

  const flush = () => {
    if (!paragraph.length) return;
    const text = paragraph.join(' ');
    // A paragraph holding nothing but an image becomes a figure.
    const lone = text.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (lone) {
      out.push(
        `<figure class="figure">${inline(text)}` +
        (lone[1] ? `<figcaption>${inline(lone[1])}</figcaption>` : '') +
        '</figure>'
      );
    } else {
      out.push(`<p>${inline(text)}</p>`);
    }
    paragraph = [];
  };

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith('```')) {
      flush();
      const language = line.slice(3).trim();
      const code = [];
      i += 1;
      while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]);
      i += 1;
      const attr = language ? ` class="language-${language}"` : '';
      const label = language ? ` data-lang="${escapeHtml(language)}"` : '';
      out.push(`<pre${label}><code${attr}>${escapeHtml(code.join('\n'))}</code></pre>`);
      continue;
    }

    if (!line.trim()) {
      flush();
      i += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,})\s*$/.test(line)) {
      flush();
      out.push('<hr>');
      i += 1;
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      flush();
      const level = heading[1].length;
      out.push(`<h${level} id="${slugify(heading[2])}">${inline(heading[2])}</h${level}>`);
      i += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      flush();
      const quoted = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) quoted.push(lines[i++].replace(/^>\s?/, ''));
      out.push(`<blockquote>${markdown(quoted.join('\n'))}</blockquote>`);
      continue;
    }

    if (BULLET.test(line) || NUMBER.test(line)) {
      flush();
      const ordered = NUMBER.test(line);
      const marker = ordered ? NUMBER : BULLET;
      const items = [];

      while (i < lines.length && marker.test(lines[i])) {
        let item = lines[i++].replace(marker, '');
        while (i < lines.length && /^\s{2,}\S/.test(lines[i])) item += ` ${lines[i++].trim()}`;
        items.push(`<li>${inline(item)}</li>`);
      }

      out.push(ordered ? `<ol>${items.join('')}</ol>` : `<ul>${items.join('')}</ul>`);
      continue;
    }

    paragraph.push(line.trim());
    i += 1;
  }

  flush();
  return out.join('\n');
}

// Second-level headings, in document order — the table of contents.
export function headingsFrom(html) {
  return [...html.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)].map((match) => ({
    id: match[1],
    text: match[2].replace(/<[^>]+>/g, '')
  }));
}

export function readingTime(text) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return { words, minutes: Math.max(1, Math.round(words / 220)) };
}

// Flattened text for the search index.
export function plain(html) {
  return html
    .replace(/<pre[\s\S]*?<\/pre>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}
