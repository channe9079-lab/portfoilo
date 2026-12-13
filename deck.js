/* OH BYUNG CHAN — proposal deck viewer
   deck.html?id={slug} → decks/{slug}/01.webp ... built from decks/manifest.json */
(function () {
  'use strict';

  var deck = document.getElementById('deck');
  var state = document.getElementById('dstate');
  var brandEl = document.getElementById('dbrand');
  var kindEl = document.getElementById('dkind');
  var countEl = document.getElementById('dcount');
  var topBtn = document.getElementById('dtop');
  var progEl = document.getElementById('dprogress');

  var slug = '';
  try { slug = new URLSearchParams(location.search).get('id') || ''; } catch (e) { slug = ''; }
  slug = slug.replace(/[^a-z0-9-]/gi, '');

  var pages = [];
  var total = 0;
  var current = 0;

  function fail(msg) {
    if (!deck) return;
    deck.innerHTML = '';
    var box = document.createElement('div');
    box.className = 'deck__state';
    box.innerHTML = msg + '<br><br><a href="./index.html#portfolio">← Portfolio로 돌아가기</a>';
    deck.appendChild(box);
    if (countEl) countEl.textContent = '—';
  }

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function build(info) {
    total = info.pages;
    document.title = info.title + ' · ' + info.kind + ' — 오병찬 OH BYUNG CHAN';
    if (brandEl) brandEl.textContent = info.title;
    if (kindEl) kindEl.textContent = info.kind;
    if (countEl) countEl.innerHTML = '<b>1</b> / ' + total;

    var frag = document.createDocumentFragment();
    for (var i = 1; i <= total; i++) {
      var fig = document.createElement('figure');
      fig.className = 'deck__page';
      fig.id = 'p' + i;

      var img = document.createElement('img');
      img.src = './decks/' + slug + '/' + pad(i) + '.webp';
      img.width = info.w || 1600;
      img.height = info.h || 900;
      img.alt = info.title + ' ' + info.kind + ' ' + i + '페이지';
      img.decoding = 'async';
      img.draggable = false;
      if (i <= 2) {
        img.loading = 'eager';
        if (i === 1) img.setAttribute('fetchpriority', 'high');
      } else {
        img.loading = 'lazy';
      }
      fig.appendChild(img);

      var no = document.createElement('figcaption');
      no.className = 'deck__no';
      no.textContent = i + ' / ' + total;
      fig.appendChild(no);

      frag.appendChild(fig);
      pages.push(fig);
    }

    deck.innerHTML = '';
    deck.appendChild(frag);

    var end = document.createElement('p');
    end.className = 'deck__state';
    end.style.minHeight = '0';
    end.style.padding = '26px 0 10px';
    end.innerHTML = '기획서 끝 · <a href="./index.html#portfolio">Portfolio로 돌아가기</a>';
    deck.appendChild(end);

    render();
  }

  /* ---------- reading position ---------- */
  function barH() {
    var bar = document.querySelector('.dbar');
    return bar ? bar.getBoundingClientRect().height : 52;
  }

  function nearestIndex() {
    var anchor = barH() + 36 + (window.scrollY || 0);
    var best = 0;
    var bestDist = Infinity;
    for (var i = 0; i < pages.length; i++) {
      var r = pages[i].getBoundingClientRect();
      var top = r.top + window.scrollY;
      var bottom = top + r.height;
      var dist = anchor < top ? top - anchor : (anchor > bottom ? anchor - bottom : 0);
      if (dist < bestDist) { bestDist = dist; best = i; }
    }
    return best;
  }

  var ticking = false;

  function render() {
    if (!pages.length) return;
    var i = nearestIndex();
    if (i !== current) {
      current = i;
      if (countEl) countEl.innerHTML = '<b>' + (i + 1) + '</b> / ' + total;
      if (history.replaceState) history.replaceState(null, '', '#p' + (i + 1));
    }
    var docH = document.documentElement.scrollHeight - window.innerHeight;
    var pct = docH > 0 ? Math.min(1, Math.max(0, (window.scrollY || 0) / docH)) : 0;
    if (progEl) progEl.style.width = (pct * 100).toFixed(2) + '%';
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () { ticking = false; render(); });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  if (topBtn) {
    topBtn.addEventListener('click', function () {
      var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  /* ---------- keyboard: page by page ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = (e.target && e.target.tagName) || '';
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(tag)) return;
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'j') {
      e.preventDefault();
      var n = Math.min(pages.length - 1, nearestIndex() + 1);
      if (pages[n]) pages[n].scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'k') {
      e.preventDefault();
      var p = Math.max(0, nearestIndex() - 1);
      if (pages[p]) pages[p].scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    } else if (e.key === 'Home') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    }
  });

  /* ---------- boot ---------- */
  if (!slug) { fail('기획서를 찾을 수 없습니다.'); return; }

  if (!window.fetch) { fail('이 브라우저에서는 기획서를 열 수 없습니다.'); return; }

  fetch('./decks/manifest.json', { cache: 'no-cache' })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      var info = data && data.decks && data.decks[slug];
      if (!info) { fail('기획서를 찾을 수 없습니다.'); return; }
      build(info);
    })
    .catch(function () { fail('기획서를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.'); });
})();
