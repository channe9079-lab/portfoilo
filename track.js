/* OH BYUNG CHAN — 접속 로그 (index.html / deck.html 공용)
   목적: 누가 · 언제 · 어디서(지역) · 어떤 기기로 · 무엇을 봤는지 한 줄씩 기록
   원칙: 어떤 오류가 나도 화면·스크롤·성능에 영향을 주지 않습니다 (전부 try/catch) */
(function () {
  'use strict';

  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbxUurtBZLM888iaq5_qT1RRnRUWgdlgTzLt4LiJ2lEJRQVmsqfI0oIMdgVNqMSUrLAA/exec';
  var currentPage = '';

  /* ---------------- sessionStorage helpers ---------------- */

  function read(key) {
    try { return sessionStorage.getItem(key); } catch (e) { return null; }
  }

  function write(key, value) {
    try { sessionStorage.setItem(key, value); } catch (e) {}
  }

  /* 한 방문(탭) 안에서 메인 → Contact → 기획서 01 흐름을 묶는 6자리 ID */
  function sessionId() {
    var v = read('pc_sid');
    if (v) return v;
    var chars = 'abcdefghijkmnpqrstuvwxyz23456789';
    v = '';
    for (var i = 0; i < 6; i++) v += chars.charAt(Math.floor(Math.random() * chars.length));
    write('pc_sid', v);
    return v;
  }

  /* ---------------- 기기 / OS / 브라우저 ---------------- */

  function iosVersion(ua) {
    var m = /OS (\d+)[_.](\d+)/.exec(ua);
    return m ? ' ' + m[1] + '.' + m[2] : '';
  }

  function osName(ua) {
    var m;
    if (/iPhone/.test(ua)) return 'iPhone (iOS' + iosVersion(ua) + ')';
    if (/iPod/.test(ua)) return 'iPod (iOS)';
    if (/iPad/.test(ua)) return 'iPad (iPadOS)';
    /* iPadOS 13+ 는 Macintosh 로 표기되므로 터치 지원 여부로 구분 */
    if (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) return 'iPad (iPadOS)';
    if (/Android/.test(ua)) {
      m = /Android\s([\d.]+)?[^;]*;\s*([^;)]+?)(?:\sBuild[^;)]*)?[;)]/.exec(ua);
      var model = m && m[2] ? m[2].replace(/;.*$/, '').replace(/\s+wv$/, '').trim() : '';
      var ver = m && m[1] ? m[1].split('.')[0] : '';
      if (model) return model + ' (Android' + (ver ? ' ' + ver : '') + ')';
      return 'Android' + (ver ? ' (Android ' + ver + ')' : '');
    }
    if (/CrOS/.test(ua)) return 'Chromebook (ChromeOS)';
    if (/Macintosh|Mac OS X/.test(ua)) return 'Mac (macOS)';
    if (/Windows/.test(ua)) return 'Windows';
    if (/Linux|X11/.test(ua)) return 'Linux';
    return '알 수 없는 기기';
  }

  function browserName(ua) {
    if (/KAKAOTALK/i.test(ua)) return '카카오톡 인앱';
    if (/NAVER\(inapp|NAVER\(/i.test(ua)) return '네이버 인앱';
    if (/Instagram/i.test(ua)) return '인스타 인앱';
    if (/FBAN|FBAV|FB_IAB/i.test(ua)) return '페이스북 인앱';
    if (/LineApp|Line\/\d/i.test(ua)) return '라인 인앱';
    if (/KAKAOSTORY/i.test(ua)) return '카카오스토리 인앱';
    if (/DaumApps|Daum\b/i.test(ua)) return '다음 인앱';
    if (/Band\/\d/i.test(ua)) return '밴드 인앱';
    if (/Toss/i.test(ua)) return '토스 인앱';
    if (/Whale/i.test(ua)) return '웨일';
    if (/EdgA?\/|Edg\//i.test(ua)) return 'Edge';
    if (/OPR\//i.test(ua)) return 'Opera';
    if (/SamsungBrowser/i.test(ua)) return '삼성 인터넷';
    if (/CriOS|Chrome\//i.test(ua)) return 'Chrome';
    if (/FxiOS|Firefox\//i.test(ua)) return 'Firefox';
    if (/Safari\//.test(ua)) return 'Safari';
    return '기타 브라우저';
  }

  function deviceName() {
    var ua = '';
    try { ua = navigator.userAgent || ''; } catch (e) {}
    return osName(ua) + ' · ' + browserName(ua);
  }

  /* ---------------- 유입 경로 ---------------- */

  function refName() {
    var ref = '';
    try { ref = document.referrer || ''; } catch (e) {}
    if (!ref) return '직접 접속 / 인앱';
    try {
      var a = document.createElement('a');
      a.href = ref;
      var host = (a.hostname || '').replace(/^www\./, '');
      if (!host) return '직접 접속 / 인앱';
      if (/chan9079\.kro\.kr$/i.test(host)) return '사이트 내부 이동';
      var path = a.pathname && a.pathname !== '/' ? a.pathname : '';
      var out = host + path;
      return out.length > 90 ? out.slice(0, 90) + '…' : out;
    } catch (e) {
      return '직접 접속 / 인앱';
    }
  }

  /* ---------------- 접속 지역 (IP 기반 · 세션당 1회) ---------------- */

  function region(cb) {
    var cached = read('pc_region');
    if (cached) return cb(cached);

    var done = false;
    var ctl = null;
    try { if (window.AbortController) ctl = new AbortController(); } catch (e) { ctl = null; }

    function finish(v) {
      if (done) return;
      done = true;
      try { if (ctl) ctl.abort(); } catch (e) {}
      write('pc_region', v);
      cb(v);
    }

    var timer = window.setTimeout(function () { finish('미확인'); }, 1600);

    try {
      fetch('https://ipwho.is/?fields=success,city,region,country_code', {
        cache: 'no-store',
        signal: ctl ? ctl.signal : undefined
      })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          window.clearTimeout(timer);
          if (!d || d.success === false) return finish('미확인');
          var where = [];
          if (d.city) where.push(d.city);
          else if (d.region) where.push(d.region);
          if (d.country_code) where.push(d.country_code);
          finish(where.length ? where.join(', ') : '미확인');
        })
        .catch(function () {
          window.clearTimeout(timer);
          finish('미확인');
        });
    } catch (e) {
      window.clearTimeout(timer);
      finish('미확인');
    }
  }

  /* ---------------- 전송 ---------------- */

  function viaGet(d) {
    try {
      var q = [];
      function add(k, v) { if (v !== undefined && v !== null && v !== '') q.push(k + '=' + encodeURIComponent(v)); }
      add('page', d.page);
      add('event', d.event);
      add('region', d.region);
      add('device', d.device);
      add('ref', d.ref);
      add('screen', d.screen);
      add('session', d.sid);
      var img = new Image();
      img.src = ENDPOINT + '?' + q.join('&') + '&_=' + Date.now();
    } catch (e) {}
  }

  function send(d) {
    var body = JSON.stringify(d);
    try {
      if (navigator.sendBeacon) {
        var blob = new Blob([body], { type: 'text/plain;charset=UTF-8' });
        if (navigator.sendBeacon(ENDPOINT, blob)) return;
      }
    } catch (e) {}
    try {
      fetch(ENDPOINT, {
        method: 'POST',
        mode: 'no-cors',
        keepalive: true,
        cache: 'no-store',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: body
      })['catch'](function () { viaGet(d); });
    } catch (e) {
      viaGet(d);
    }
  }

  function log(page, event) {
    try {
      if (!page || !event) return;
      var key = 'pc_log_' + page + '|' + event;
      if (read(key)) return;
      write(key, '1');
      region(function (where) {
        try {
          send({
            page: page,
            event: event,
            region: where,
            device: deviceName(),
            ref: refName(),
            screen: (window.innerWidth || 0) + 'x' + (window.innerHeight || 0),
            sid: sessionId(),
            ts: new Date().toISOString()
          });
        } catch (e) {}
      });
    } catch (e) {}
  }

  /* ---------------- 공개 API ---------------- */

  window.PCTrack = {
    page: function (name, event) {
      currentPage = name || '';
      log(currentPage, event || '페이지 진입');
    },
    event: function (event, page) {
      log(page || currentPage, event);
    },
    current: function () { return currentPage; }
  };

  /* 메인 페이지는 자동으로 진입 기록 (deck.html 은 deck.js 가 기획서 제목으로 기록) */
  function boot() {
    try {
      if (document.body && document.body.classList.contains('deckpage')) return;
      window.PCTrack.page('메인 페이지');
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
