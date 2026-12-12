/* OH BYUNG CHAN — Portfolio : scroll tracking, jump menu, keyboard nav */
(function () {
  'use strict';

  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var count = document.getElementById('count');
  var progress = document.getElementById('progress');
  var jump = document.getElementById('jump');
  var totop = document.getElementById('totop');
  var total = slides.length || 22;
  var current = 0;

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- which slide sits at the reading position ---------- */
  function nearestIndex() {
    /* reading position: a short band under the top bar, never the middle of a tall screen,
       so the first slide reads as 1 / 22 on phones where slides are short */
    var anchor = Math.min(window.innerHeight * 0.42, 240) + (window.scrollY || 0);
    var best = 0;
    var bestDist = Infinity;
    for (var i = 0; i < slides.length; i++) {
      var r = slides[i].getBoundingClientRect();
      var top = r.top + window.scrollY;
      var bottom = top + r.height;
      var dist = anchor < top ? top - anchor : (anchor > bottom ? anchor - bottom : 0);
      if (dist < bestDist) { bestDist = dist; best = i; }
    }
    return best;
  }

  function render() {
    var i = nearestIndex();
    if (i !== current) {
      current = i;
      if (count) count.innerHTML = '<b>' + (i + 1) + '</b> / ' + total;
      if (jump) jump.value = slides[i].id;
      if (history.replaceState) {
        history.replaceState(null, '', '#' + slides[i].id);
      }
    }
    var docH = document.documentElement.scrollHeight - window.innerHeight;
    var pct = docH > 0 ? Math.min(1, Math.max(0, (window.scrollY || 0) / docH)) : 0;
    if (progress) progress.style.width = (pct * 100).toFixed(2) + '%';

    if (totop) {
      if ((window.scrollY || 0) > window.innerHeight * 0.7) totop.classList.add('is-on');
      else totop.classList.remove('is-on');
    }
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
  window.addEventListener('resize', onScroll);

  /* ---------- jump menu ---------- */
  if (jump) {
    jump.addEventListener('change', function () {
      var target = document.getElementById(jump.value);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        jump.blur();
      }
    });
  }

  /* ---------- back to top ---------- */
  if (totop) {
    totop.addEventListener('click', function () {
      var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  /* ---------- keyboard: slide by slide ---------- */
  function goTo(i) {
    var n = Math.max(0, Math.min(slides.length - 1, i));
    slides[n].scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start'
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = (e.target && e.target.tagName) || '';
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(tag)) return;

    switch (e.key) {
      case 'ArrowDown':
      case 'PageDown':
      case 'j':
        e.preventDefault();
        goTo(nearestIndex() + 1);
        break;
      case 'ArrowUp':
      case 'PageUp':
      case 'k':
        e.preventDefault();
        goTo(nearestIndex() - 1);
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
  if (location.hash) {
    var start = document.getElementById(location.hash.slice(1));
    if (start) {
      var img = start.querySelector('img');
      if (img) img.loading = 'eager';
      window.requestAnimationFrame(function () {
        start.scrollIntoView({ block: 'start' });
      });
    }
  }
  render();
})();
