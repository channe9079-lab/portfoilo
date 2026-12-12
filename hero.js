/* OH BYUNG CHAN — intro hero: contact modal, portfolio jump, top bar reveal */
(function () {
  'use strict';

  var body = document.body;
  var bar = document.querySelector('.bar');
  var portfolio = document.getElementById('portfolio');
  var modal = document.getElementById('contact');
  var openBtn = document.getElementById('openContact');
  var goBtn = document.getElementById('goPortfolio');
  var scrollHint = document.getElementById('scrollHint');
  var toast = document.getElementById('toast');
  var toastTimer = null;

  function barH() { return bar ? bar.getBoundingClientRect().height : 52; }
  function reduced() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function notify(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-on');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toast.classList.remove('is-on'); }, 2200);
  }

  /* ---------------- jump to the 22 slides ---------------- */

  function goPortfolio() {
    if (!portfolio) return;
    var y = portfolio.getBoundingClientRect().top + (window.pageYOffset || 0) - (barH() + 14);
    window.scrollTo({ top: Math.max(0, y), behavior: reduced() ? 'auto' : 'smooth' });
  }

  if (goBtn) goBtn.addEventListener('click', goPortfolio);
  if (scrollHint) scrollHint.addEventListener('click', goPortfolio);

  /* ---------------- top bar appears once the slides arrive ---------------- */

  function setHeroState(isHero) { body.classList.toggle('hero', isHero); }

  if (portfolio && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { setHeroState(!en.isIntersecting); });
    }, { root: null, rootMargin: '0px 0px -55% 0px', threshold: 0 });
    io.observe(portfolio);
  } else if (portfolio) {
    var onScroll = function () {
      setHeroState(portfolio.getBoundingClientRect().top > window.innerHeight * 0.45);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------------- contact modal ---------------- */

  var lastFocus = null;

  function focusables() {
    if (!modal) return [];
    return Array.prototype.slice.call(
      modal.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
    );
  }

  function openModal() {
    if (!modal) return;
    lastFocus = document.activeElement;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    body.classList.add('is-locked');
    window.setTimeout(function () {
      var first = modal.querySelector('.cm__close');
      if (first) first.focus();
    }, 80);
  }

  function closeModal() {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    body.classList.remove('is-locked');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  if (openBtn) openBtn.addEventListener('click', openModal);
  if (modal) {
    modal.setAttribute('aria-hidden', 'true');
    modal.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.closest && t.closest('[data-close]')) {
        e.preventDefault();
        closeModal();
      }
    });
  }

  document.addEventListener('keydown', function (e) {
    if (!modal || !modal.classList.contains('is-open')) return;
    if (e.key === 'Escape' || e.key === 'Esc') {
      e.preventDefault();
      closeModal();
      return;
    }
    if (e.key === 'Tab') {
      var f = focusables();
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------------- one-click copy ---------------- */

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.className = 'cm__fallback';
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0;pointer-events:none';
    document.body.appendChild(ta);
    var ok = false;
    try {
      ta.select();
      ta.setSelectionRange(0, text.length);
      ok = document.execCommand('copy');
    } catch (err) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text, btn) {
    var label = btn.querySelector('span') || btn;
    var original = label.textContent;

    function done() {
      label.textContent = 'Copied';
      btn.classList.add('is-done');
      window.clearTimeout(btn._copyTimer);
      btn._copyTimer = window.setTimeout(function () {
        label.textContent = original;
        btn.classList.remove('is-done');
      }, 1600);
    }
    function fail() { notify('복사가 막혔습니다. 길게 눌러 직접 복사해 주세요.'); }

    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () {
        if (fallbackCopy(text)) done(); else fail();
      });
    } else if (fallbackCopy(text)) {
      done();
    } else {
      fail();
    }
  }

  Array.prototype.forEach.call(document.querySelectorAll('.cm__copy'), function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      copyText(btn.getAttribute('data-copy') || '', btn);
    });
  });

  /* ---------------- misc ---------------- */

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
