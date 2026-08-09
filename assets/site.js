/* Longhand — interface behaviour.
   Theme toggle · search over search.json · table of contents · reading progress ·
   copy buttons on code blocks · tag filtering on the archive. No dependencies. */

(function () {
  'use strict';

  var base = window.SITE_BASE || '';
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var root = document.documentElement;

  /* Theme -------------------------------------------------------------- */
  (function theme() {
    var button = $('#theme-toggle');
    if (!button) return;

    var system = window.matchMedia('(prefers-color-scheme: dark)');

    var resolve = function () {
      return root.dataset.theme || (system.matches ? 'dark' : 'light');
    };

    var apply = function (name) {
      root.dataset.theme = name;
      button.setAttribute('aria-label', name === 'dark' ? 'Switch to the light theme' : 'Switch to the dark theme');
      try { localStorage.setItem('longhand.theme', name); } catch (e) { /* private mode */ }
    };

    apply(resolve());
    button.addEventListener('click', function () {
      apply(resolve() === 'dark' ? 'light' : 'dark');
    });
  })();

  /* Reading progress ---------------------------------------------------- */
  (function progress() {
    var bar = $('#progress');
    var article = $('.post');
    if (!bar || !article) return;

    var ticking = false;
    var frame = function () {
      var start = article.offsetTop;
      var span = article.offsetHeight - window.innerHeight * 0.4;
      var seen = window.scrollY - start;
      var ratio = span > 0 ? seen / span : 0;
      bar.style.width = Math.max(0, Math.min(1, ratio)) * 100 + '%';
      ticking = false;
    };

    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(frame);
    }, { passive: true });
    frame();
  })();

  /* Table of contents --------------------------------------------------- */
  (function contents() {
    var links = $$('.toc a');
    if (!links.length || !('IntersectionObserver' in window)) return;

    var headings = links
      .map(function (link) { return document.getElementById(link.getAttribute('href').slice(1)); })
      .filter(Boolean);

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (link) {
          link.classList.toggle('is-current', link.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-88px 0px -70% 0px' });

    headings.forEach(function (heading) { io.observe(heading); });
  })();

  /* Copy buttons -------------------------------------------------------- */
  (function copy() {
    $$('.prose pre').forEach(function (pre) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'copy';
      button.textContent = 'Copy';

      button.addEventListener('click', function () {
        var code = pre.querySelector('code');
        var text = code ? code.textContent : '';
        var done = function () {
          button.textContent = 'Copied';
          window.setTimeout(function () { button.textContent = 'Copy'; }, 1600);
        };

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, function () { button.textContent = 'Press ⌘C'; });
          return;
        }

        var area = document.createElement('textarea');
        area.value = text;
        document.body.appendChild(area);
        area.select();
        try { document.execCommand('copy'); done(); } catch (e) { button.textContent = 'Press ⌘C'; }
        document.body.removeChild(area);
      });

      pre.appendChild(button);
    });
  })();

  /* Archive tag filter --------------------------------------------------- */
  (function filter() {
    var bar = $('#tag-filter');
    if (!bar) return;

    var buttons = $$('button', bar);
    var rows = $$('.entries li');
    var years = $$('.year');
    var empty = $('#archive-empty');

    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        var tag = button.dataset.tag;
        buttons.forEach(function (other) { other.setAttribute('aria-pressed', String(other === button)); });

        var shown = 0;
        rows.forEach(function (row) {
          var tags = (row.dataset.tags || '').split(' ');
          var visible = tag === 'all' || tags.indexOf(tag) !== -1;
          row.hidden = !visible;
          if (visible) shown += 1;
        });

        years.forEach(function (year) {
          year.hidden = !$$('.entries li', year).some(function (row) { return !row.hidden; });
        });

        empty.hidden = shown !== 0;
      });
    });
  })();

  /* Search --------------------------------------------------------------- */
  (function search() {
    var overlay = $('#search');
    var input = $('#search-input');
    var results = $('#search-results');
    var openBtn = $('#search-open');
    if (!overlay || !input) return;

    var index = null;
    var loading = null;
    var active = -1;
    var lastFocus = null;

    function load() {
      if (index) return Promise.resolve(index);
      if (!loading) {
        loading = fetch(base + '/search.json')
          .then(function (r) { return r.json(); })
          .then(function (data) { index = data; return index; })
          .catch(function () { index = []; return index; });
      }
      return loading;
    }

    function escapeHtml(text) {
      return text.replace(/[&<>"]/g, function (ch) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch];
      });
    }

    function highlight(text, query) {
      var at = text.toLowerCase().indexOf(query);
      if (at === -1) return escapeHtml(text.slice(0, 130)) + '…';
      var from = Math.max(0, at - 45);
      var slice = text.slice(from, at + query.length + 90);
      return (from > 0 ? '…' : '') +
        escapeHtml(slice).replace(new RegExp('(' + query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>') +
        '…';
    }

    function score(post, query) {
      var title = post.title.toLowerCase();
      if (title.indexOf(query) !== -1) return 3;
      if (post.tags.join(' ').toLowerCase().indexOf(query) !== -1) return 2;
      if (post.summary.toLowerCase().indexOf(query) !== -1) return 2;
      if (post.text.toLowerCase().indexOf(query) !== -1) return 1;
      return 0;
    }

    function render(query) {
      var q = query.trim().toLowerCase();
      results.innerHTML = '';
      active = -1;

      if (!q) {
        results.innerHTML = '<p class="search__none">Type to search titles, topics and text.</p>';
        return;
      }

      var hits = (index || [])
        .map(function (post) { return { post: post, rank: score(post, q) }; })
        .filter(function (hit) { return hit.rank > 0; })
        .sort(function (a, b) { return b.rank - a.rank || b.post.date.localeCompare(a.post.date); })
        .slice(0, 8);

      if (!hits.length) {
        results.innerHTML = '<p class="search__none">Nothing matches “' + escapeHtml(query) + '”.</p>';
        return;
      }

      hits.forEach(function (hit) {
        var link = document.createElement('a');
        link.href = base + hit.post.url;
        link.innerHTML =
          '<h3>' + escapeHtml(hit.post.title) + '</h3>' +
          '<p>' + highlight(hit.post.text || hit.post.summary, q) + '</p>';
        results.appendChild(link);
      });
    }

    function move(delta) {
      var links = $$('a', results);
      if (!links.length) return;
      active = (active + delta + links.length) % links.length;
      links.forEach(function (link, i) { link.classList.toggle('is-active', i === active); });
      links[active].scrollIntoView({ block: 'nearest' });
    }

    function open() {
      lastFocus = document.activeElement;
      overlay.hidden = false;
      document.body.classList.add('is-locked');
      load().then(function () { render(input.value); });
      input.focus();
      input.select();
    }

    function close() {
      overlay.hidden = true;
      document.body.classList.remove('is-locked');
      if (lastFocus) lastFocus.focus();
    }

    openBtn.addEventListener('click', open);
    $('#search-close').addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    input.addEventListener('input', function () { render(input.value); });

    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      if (e.key === 'Enter') {
        var current = $$('a', results)[active] || $$('a', results)[0];
        if (current) { e.preventDefault(); window.location.href = current.href; }
      }
    });

    document.addEventListener('keydown', function (e) {
      var tag = (e.target.tagName || '').toLowerCase();
      if (e.key === 'Escape' && !overlay.hidden) { close(); return; }
      if (tag === 'input' || tag === 'textarea') return;
      if (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        open();
      }
    });
  })();
})();
