/* OH BYUNG CHAN — Portfolio : scroll tracking, jump menu, keyboard nav
   geometry is cached, so scrolling never reads layout */
(function () {
  'use strict';

  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var count = document.getElementById('count');
  var progress = document.getElementById('progress');
  var jump = document.getElementById('jump');
  var totop = document.getElementById('totop');
  var total = slides.length || 22;
  var current = -1;

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- reload / bfcache: always come back to the intro, never mid-page ---------- */

  if ('scrollRestoration' in history) {
    try { history.scrollRestoration = 'manual'; } catch (e) {}
  }

  (function startAtTop() {
    var nav = null;
    try { nav = performance.getEntriesByType('navigation')[0]; } catch (e) { nav = null; }
    var isReload = !!nav && nav.type === 'reload';

    function reset() {
      if (location.hash && history.replaceState) {
        history.replaceState(null, '', location.pathname + location.search);
      }
      window.scrollTo(0, 0);
    }

    if (isReload) reset();
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) window.setTimeout(reset, 0);
    });
  })();

  /* ---------- cached geometry ---------- */

  var tops = [];
  var bottoms = [];
  var docSpan = 1;
  var viewH = 0;

  function measure() {
    viewH = window.innerHeight;
    tops.length = 0;
    bottoms.length = 0;
    for (var i = 0; i < slides.length; i++) {
      var el = slides[i];
      var t = el.offsetTop;
      tops.push(t);
      bottoms.push(t + el.offsetHeight);
    }
    docSpan = Math.max(1, document.documentElement.scrollHeight - viewH);
    render(true);
  }

  /* ---------- which slide sits at the reading position ---------- */

  function nearestIndex() {
    if (!tops.length) return 0;
    /* reading position: a short band under the top bar, never the middle of a tall screen,
       so the first slide reads as 1 / 22 on phones where slides are short */
    var anchor = Math.min(viewH * 0.42, 240) + (window.pageYOffset || window.scrollY || 0);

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

  /* ---------- jump menu: nearest listed section at or above this slide ---------- */

  var jumpTargets = [];
  if (jump) {
    for (var oi = 0; oi < jump.options.length; oi++) {
      var m = /^slide-(\d+)$/.exec(jump.options[oi].value);
      if (m) jumpTargets.push({ value: jump.options[oi].value, n: parseInt(m[1], 10) });
    }
    jumpTargets.sort(function (a, b) { return a.n - b.n; });
  }

  function jumpValueFor(i) {
    if (!jumpTargets.length) return null;
    var n = i + 1;
    var pick = jumpTargets[0].value;
    for (var k = 0; k < jumpTargets.length; k++) {
      if (jumpTargets[k].n <= n) pick = jumpTargets[k].value;
    }
    return pick;
  }

  function render(force) {
    var i = nearestIndex();
    if (i !== current) {
      current = i;
      if (count) count.innerHTML = '<b>' + (i + 1) + '</b> / ' + total;
      if (jump) {
        var jv = jumpValueFor(i);
        if (jv) jump.value = jv;
      }
    }

    var y = window.pageYOffset || window.scrollY || 0;
    var pct = docSpan > 0 ? Math.min(1, Math.max(0, y / docSpan)) : 0;
    /* transform only: composited, no layout or paint */
    if (progress) progress.style.transform = 'scaleX(' + pct.toFixed(4) + ')';

    if (totop) {
      if (y > viewH * 0.7) totop.classList.add('is-on');
      else totop.classList.remove('is-on');
    }
    if (force) return;
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      render();
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      measure();
      onScroll();
    }, 160);
  });

  window.addEventListener('orientationchange', function () {
    window.setTimeout(measure, 260);
  });

  window.addEventListener('load', measure);

  /* ---------- warm the rest of the slides so nothing decodes mid-scroll ---------- */

  (function warmSlides() {
    if (!slides.length) return;

    function warm(el) {
      var img = el.querySelector('img');
      if (!img) return Promise.resolve();
      img.loading = 'eager';
      if (img.decode) return img.decode().catch(function () {});
      return new Promise(function (res) {
        if (img.complete) return res();
        img.addEventListener('load', res, { once: true });
        img.addEventListener('error', res, { once: true });
      });
    }

    var i = 6; /* the first six are eager in the markup */

    function step() {
      if (i >= slides.length) return;
      warm(slides[i++]).then(function () {
        window.setTimeout(step, 60);
      });
    }

    function start() {
      if ('requestIdleCallback' in window) {
        window.requestIdleCallback(step, { timeout: 1200 });
      } else {
        window.setTimeout(step, 200);
      }
    }

    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start);
  })();

  /* ---------- jump menu ---------- */

  /* tell the hero watcher that a deliberate jump is in progress, so the
     intro/slides auto-glide never hijacks a menu or keyboard jump */
  function announceJump() {
    try { document.dispatchEvent(new CustomEvent('portfolio:navigate')); } catch (e) {}
  }

  if (jump) {
    jump.addEventListener('change', function () {
      var target = document.getElementById(jump.value);
      if (target) {
        announceJump();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        jump.blur();
      }
    });
  }

  /* ---------- back to top ---------- */

  if (totop) {
    totop.addEventListener('click', function () {
      var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      announceJump();
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  /* ---------- keyboard: slide by slide ---------- */

  function goTo(i) {
    var n = Math.max(0, Math.min(slides.length - 1, i));
    announceJump();
    slides[n].scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start'
    });
  }

  function scrollY() { return window.pageYOffset || window.scrollY || 0; }

  /* still on the hero, before the first slide comes up */
  function onHero() {
    return !tops.length || scrollY() < tops[0] - viewH * 0.35;
  }

  function toTop() {
    announceJump();
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = (e.target && e.target.tagName) || '';
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(tag)) return;
    /* an open dialog owns the keyboard */
    if (document.querySelector('.cm.is-open')) return;

    switch (e.key) {
      case 'ArrowDown':
      case 'PageDown':
      case 'j':
        e.preventDefault();
        /* from the hero, the first slide is the next stop, not the second */
        goTo(onHero() ? 0 : nearestIndex() + 1);
        break;
      case 'ArrowUp':
      case 'PageUp':
      case 'k':
        e.preventDefault();
        /* from the top of the first slide, go back up to the hero */
        if (tops.length && nearestIndex() === 0 && scrollY() <= tops[0] + viewH * 0.25) {
          toTop();
        } else {
          goTo(nearestIndex() - 1);
        }
        break;
      case 'Home':
        e.preventDefault();
        goTo(0);
        break;
      case 'End':
        e.preventDefault();
        goTo(slides.length - 1);
        break;
    }
  });

  /* ---------- boot ---------- */

  measure();

  if (location.hash) {
    var hashId = location.hash.slice(1);
    /* dialogs are opened by hero.js; do not scroll to them */
    var start = (hashId === 'proposals' || hashId === 'contact') ? null : document.getElementById(hashId);
    if (start) {
      var img = start.querySelector('img');
      if (img) img.loading = 'eager';
      window.requestAnimationFrame(function () {
        start.scrollIntoView({ block: 'start' });
        measure();
      });
    }
  }

  render(true);
})();
