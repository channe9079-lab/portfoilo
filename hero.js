/* OH BYUNG CHAN — intro hero: contact modal, portfolio jump, top bar reveal */
(function () {
  'use strict';

  var body = document.body;
  var bar = document.querySelector('.bar');
  var intro = document.getElementById('intro');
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

  function portfolioY() {
    if (!portfolio) return 0;
    return Math.max(0, portfolio.getBoundingClientRect().top + (window.pageYOffset || 0) - (barH() + 14));
  }

  var navLockUntil = 0;

  function lockNav(ms) { navLockUntil = Date.now() + (ms || 900); }

  function goPortfolio() {
    if (!portfolio) return;
    lockNav(1000);
    window.scrollTo({ top: portfolioY(), behavior: reduced() ? 'auto' : 'smooth' });
  }

  if (goBtn) goBtn.addEventListener('click', goPortfolio);
  if (scrollHint) scrollHint.addEventListener('click', goPortfolio);

  /* ---------------- scroll past ~40% of the intro → glide into the slides,
                      and back up past halfway → glide to the intro ---------------- */

  var isAutoScrolling = false;
  var autoTimer = null;
  var lastY = window.pageYOffset || window.scrollY || 0;
  var introH = 0;
  var portY = 0;

  function measure() {
    introH = intro ? intro.offsetHeight : 0;
    portY = portfolioY();
  }

  measure();
  window.addEventListener('load', measure);
  window.addEventListener('resize', measure, { passive: true });
  window.addEventListener('orientationchange', measure, { passive: true });

  function glideTo(top) {
    isAutoScrolling = true;
    lockNav(800);
    window.clearTimeout(autoTimer);
    autoTimer = window.setTimeout(function () { isAutoScrolling = false; }, 650);
    /* cached target: no layout read inside the scroll handler */
    window.scrollTo({ top: top, behavior: 'smooth' });
  }

  document.addEventListener('portfolio:navigate', function () { lockNav(1500); });

  window.addEventListener('scroll', function () {
    var y = window.pageYOffset || window.scrollY || 0;
    var dy = y - lastY;
    lastY = y;

    if (isAutoScrolling || Math.abs(dy) < 2) return;
    if (Date.now() < navLockUntil) return;
    if (!introH || !portY || reduced()) return;
    if (body.classList.contains('is-locked')) return;

    if (dy > 0) {
      /* heading down past ~38% of the intro → the first slide */
      if (y >= introH * 0.38 && y < portY - 8) glideTo(portY);
    } else {
      /* heading back up past the halfway mark → the intro */
      if (y > 8 && y <= portY * 0.52) glideTo(0);
    }
  }, { passive: true });

  /* ---------------- top bar appears once the slides arrive ---------------- */

  var slideLogged = false;

  function setHeroState(isHero) {
    body.classList.toggle('hero', isHero);
    /* 첫 스크롤로 슬라이드가 화면에 들어온 순간 1회만 기록 */
    if (!isHero && !slideLogged) {
      slideLogged = true;
      try { if (window.PCTrack) window.PCTrack.event('포트폴리오 슬라이드 진입'); } catch (e) {}
    }
  }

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

  /* ---------------- modals (contact · proposals) ---------------- */

  var proposals = document.getElementById('proposals');
  var activeModal = null;
  var lastFocus = null;

  function focusables(m) {
    if (!m) return [];
    return Array.prototype.slice.call(
      m.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
    );
  }

  function openModal(m) {
    if (!m) return;
    try {
      if (window.PCTrack) {
        window.PCTrack.event(m.id === 'proposals' ? 'Proposals 열기' : 'Contact 열기');
      }
    } catch (err) {}
    lastFocus = document.activeElement;
    m.classList.add('is-open');
    m.setAttribute('aria-hidden', 'false');
    body.classList.add('is-locked');
    activeModal = m;
    window.setTimeout(function () {
      var first = m.querySelector('.cm__close');
      if (first) first.focus();
    }, 80);
  }

  function closeModal(m) {
    m = m || activeModal;
    if (!m || !m.classList.contains('is-open')) return;
    m.classList.remove('is-open');
    m.setAttribute('aria-hidden', 'true');
    body.classList.remove('is-locked');
    if (m === activeModal) activeModal = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    /* drop #proposals / #contact so a reload starts on the page, not the dialog */
    if (location.hash === '#proposals' || location.hash === '#contact') {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (err) {}
    }
  }

  if (openBtn) openBtn.addEventListener('click', function () { openModal(modal); });

  var proposalsBtn = document.getElementById('openProposals');
  var proposalsBtnBar = document.getElementById('openProposalsBar');
  if (proposalsBtn) proposalsBtn.addEventListener('click', function () { openModal(proposals); });
  if (proposalsBtnBar) proposalsBtnBar.addEventListener('click', function () { openModal(proposals); });

  [modal, proposals].forEach(function (m) {
    if (!m) return;
    m.setAttribute('aria-hidden', 'true');
    m.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.closest && t.closest('[data-close]')) {
        e.preventDefault();
        closeModal(m);
      }
    });
  });

  /* deep link: index.html#proposals / #contact opens that dialog */
  function openFromHash() {
    var h = (location.hash || '').replace(/^#/, '');
    if (h === 'proposals' && proposals) openModal(proposals);
    else if (h === 'contact' && modal) openModal(modal);
  }
  window.addEventListener('hashchange', openFromHash);
  openFromHash();

  document.addEventListener('keydown', function (e) {
    if (!activeModal) return;
    if (e.key === 'Escape' || e.key === 'Esc') {
      e.preventDefault();
      closeModal(activeModal);
      return;
    }
    if (e.key === 'Tab') {
      var f = focusables(activeModal);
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
