/* OH BYUNG CHAN — proposal deck viewer
   deck.html?id={slug} → decks/{slug}/01.webp ... built from decks/manifest.json
   geometry is cached, so scrolling never reads layout */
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

  /* Proposals 목록 번호와 같은 이름표 — 접속 로그 '페이지 / 기획서' 칸에 이 이름으로 남습니다 */
  var LABELS = {
    'hosik': '01 호식이두마리치킨',
    'monami': '02 모나미',
    'blueclub-plan': '03 서울영상광고제 영크리에이티브 · 기획서',
    'blueclub-ppm': '03 서울영상광고제 영크리에이티브 · PPM',
    'blueclub-conti': '03 서울영상광고제 영크리에이티브 · 콘티',
    'delibetter': '04 한국광고PR실학회',
    'seoulpass': '05 서울청년문화패스',
    'innocean': '06 2024 INNOCEAN S.O.S',
    'zigbang': '07 2026 제일기획 아이디어 페스티벌',
    'ringle': '08 2026 링글 서비스 기획&마케팅 공모전',
    'daehong': '09 2026 DCA 대홍 크리에이티브 어워드'
  };

  var pages = [];
  var tops = [];
  var bottoms = [];
  var total = 0;
  var current = -1;
  var docSpan = 1;
  var viewH = 0;

  /* ---------- reload / bfcache: always start from page 1 ---------- */

  if ('scrollRestoration' in history) {
    try { history.scrollRestoration = 'manual'; } catch (e) {}
  }

  var reloaded = false;
  (function startAtTop() {
    var nav = null;
    try { nav = performance.getEntriesByType('navigation')[0]; } catch (e) { nav = null; }
    reloaded = !!nav && nav.type === 'reload';

    function reset() {
      if (location.hash && history.replaceState) {
        history.replaceState(null, '', location.pathname + location.search);
      }
      window.scrollTo(0, 0);
    }

    if (reloaded) reset();
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) window.setTimeout(reset, 0);
    });
  })();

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

  /* ---------- cached geometry ---------- */

  function measure() {
    viewH = window.innerHeight;
    tops.length = 0;
    bottoms.length = 0;
    for (var i = 0; i < pages.length; i++) {
      var el = pages[i];
      var t = el.offsetTop;
      tops.push(t);
      bottoms.push(t + el.offsetHeight);
    }
    docSpan = Math.max(1, document.documentElement.scrollHeight - viewH);
    render();
  }

  function nearestIndex() {
    if (!tops.length) return 0;
    var anchor = (window.pageYOffset || window.scrollY || 0) + viewH * 0.3;
    if (anchor <= tops[0]) return 0;
    var lo = 0;
    var hi = tops.length - 1;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (tops[mid] <= anchor) lo = mid;
      else hi = mid - 1;
    }
    var i = lo;
    if (i + 1 < tops.length) {
      var dNext = tops[i + 1] - anchor;
      var dCur = anchor - bottoms[i];
      if (dCur > dNext) i++;
    }
    return i;
  }

  function render() {
    if (!pages.length) return;
    var i = nearestIndex();
    if (i !== current) {
      current = i;
      if (countEl) countEl.innerHTML = '<b>' + (i + 1) + '</b> / ' + total;
    }
    var y = window.pageYOffset || window.scrollY || 0;
    var pct = docSpan > 0 ? Math.min(1, Math.max(0, y / docSpan)) : 0;
    if (progEl) progEl.style.transform = 'scaleX(' + pct.toFixed(4) + ')';
  }

  var ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () { ticking = false; render(); });
  }

  window.addEventListener('scroll', onScroll, { passive: true });

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () { measure(); onScroll(); }, 160);
  });
  window.addEventListener('orientationchange', function () {
    window.setTimeout(measure, 260);
  });
  window.addEventListener('load', measure);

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

  /* ---------- build ---------- */

  function build(info) {
    total = info.pages;
    document.title = info.title + ' · ' + info.kind + ' — 오병찬 OH BYUNG CHAN';
    if (brandEl) brandEl.textContent = info.title;
    if (kindEl) kindEl.textContent = info.kind;
    if (countEl) countEl.innerHTML = '<b>1</b> / ' + total;

    /* 접속 로그: 어떤 기획서를 열었는지 1회 기록 */
    try {
      if (window.PCTrack) window.PCTrack.page(LABELS[slug] || info.title, '기획서 열람');
    } catch (e) {}

    var frag = document.createDocumentFragment();
    for (var i = 1; i <= total; i++) {
      var fig = document.createElement('figure');
      fig.className = 'deck__page';
      fig.id = 'p' + i;
      /* page ratio comes from the manifest so portrait-ish decks are not stretched */
      fig.style.setProperty('--ar', (info.w || 16) + ' / ' + (info.h || 9));

      var img = document.createElement('img');
      img.src = './decks/' + slug + '/' + pad(i) + '.webp?v=2';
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
    end.className = 'deck__state deck__end';
    end.style.minHeight = '0';
    end.innerHTML = '<a href="./index.html">← MAIN으로 돌아가기</a>' +
      '<a href="./index.html#proposals">Proposals 목록 →</a>';
    deck.appendChild(end);

    measure();

    if (!reloaded && location.hash && /^#p\d+$/.test(location.hash)) {
      var target = document.getElementById(location.hash.slice(1));
      if (target) window.requestAnimationFrame(function () {
        target.scrollIntoView({ block: 'start' });
        measure();
      });
    }
  }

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
