/* OH BYUNG CHAN — capture / save / copy guard
   right click · drag · selection · save/print/devtools keys · app-switch blur */
(function () {
  'use strict';

  var body = document.body;
  var toast = document.getElementById('toast');
  var toastTimer = null;
  var armed = false;
  var flashTimer = null;

  function notify(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-on');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toast.classList.remove('is-on'); }, 2200);
  }

  /* do not blur the first load or while the contact dialog is in use */
  function modalOpen() {
    return !!document.querySelector('.cm.is-open');
  }

  window.setTimeout(function () { armed = true; }, 1600);

  /* ---------------- 1. right click ---------------- */

  document.addEventListener('contextmenu', function (e) {
    e.preventDefault();
    notify('이 페이지는 캡처·저장이 제한되어 있습니다.');
    return false;
  }, true);

  /* ---------------- 2. image drag ---------------- */

  document.addEventListener('dragstart', function (e) {
    e.preventDefault();
    return false;
  }, true);

  function lockImages(root) {
    var imgs = (root || document).querySelectorAll('img');
    for (var i = 0; i < imgs.length; i++) {
      imgs[i].setAttribute('draggable', 'false');
      imgs[i].addEventListener('dragstart', function (e) { e.preventDefault(); });
    }
  }
  lockImages(document);

  /* ---------------- 3. text / image selection ---------------- */

  document.addEventListener('selectstart', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('cm__fallback')) return;
    e.preventDefault();
  }, true);

  document.addEventListener('mousedown', function (e) {
    if (e.button === 0 && e.detail > 1) e.preventDefault(); /* block double/triple click select */
  }, true);

  /* ---------------- 4. save / print / devtools / screen-capture keys ---------------- */

  function blocked(e) {
    var k = (e.key || '').toLowerCase();
    var code = e.code || '';
    var mod = e.ctrlKey || e.metaKey;

    if (mod && (k === 's' || k === 'p' || k === 'u')) return true;            /* save · print · view source */
    if (mod && e.shiftKey && (k === 's' || k === 'i' || k === 'j' || k === 'c')) return true;
    if (k === 'f12' || code === 'F12') return true;                            /* devtools */
    if (k === 'printscreen' || code === 'PrintScreen') return true;            /* screen capture */
    if (mod && e.shiftKey && (k === '3' || k === '4' || k === '5')) return true; /* OS capture */
    return false;
  }

  function flashGuard() {
    if (!armed || modalOpen()) return;
    body.classList.add('is-guarded');
    window.clearTimeout(flashTimer);
    flashTimer = window.setTimeout(function () {
      if (!document.hidden) body.classList.remove('is-guarded');
    }, 1300);
    notify('캡처·저장이 제한된 페이지입니다.');
  }

  function onKey(e) {
    if (!blocked(e)) return;
    e.preventDefault();
    e.stopPropagation();
    flashGuard();
  }

  document.addEventListener('keydown', onKey, true);
  document.addEventListener('keyup', function (e) {
    if (!blocked(e)) return;
    e.preventDefault();
    flashGuard();
  }, true);

  /* ---------------- 5. window switch / tab hidden ---------------- */

  function hideContent() {
    if (!armed || modalOpen()) return;
    body.classList.add('is-guarded');
  }
  function showContent() {
    body.classList.remove('is-guarded');
  }

  window.addEventListener('blur', function () {
    /* ignore when focus merely moved inside this page (e.g. a same-page iframe) */
    if (document.hasFocus && document.hasFocus()) return;
    hideContent();
  });

  /* iOS / Android: app switcher, tab switch, back-forward cache, app going away */
  window.addEventListener('pagehide', function () {
    body.classList.add('is-guarded');
  });

  window.addEventListener('freeze', function () {
    body.classList.add('is-guarded');
  });

  window.addEventListener('focus', showContent);
  window.addEventListener('pageshow', showContent);

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') hideContent();
    else showContent();
  });

  window.addEventListener('beforeprint', function () {
    if (armed) body.classList.add('is-guarded');
  });
  window.addEventListener('afterprint', showContent);

  /* keep the guard on while the pointer leaves to another app */
  document.addEventListener('mouseleave', function () {
    if (document.hidden) hideContent();
  });
})();
