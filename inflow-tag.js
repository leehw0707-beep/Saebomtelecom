/* =========================================================
   유입 꼬리표 (inflow-tag.js) — 2027-01-01 · 새봄통신
   모든 sms: 링크와 예약·문의 텍스트의 첫 줄에
   [브랜드 · 언어 · 페이지] 를 자동으로 붙인다.

     예) [새봄통신 · KO · /paju]
         [새봄통신 · KO · /]
         [새봄통신 · KO · /visit-request]

   · sms: 링크만 다룬다. 카카오톡 등 다른 링크는 건드리지 않는다.
   · 이미 꼬리표가 있으면 지우고 다시 붙인다 (두 번 붙지 않음 · 언어 전환 시 교체).
   · 쓰는 법: InflowTag.apply(문자본문) / InflowTag.href('sms:...') / InflowTag.decorate(root)
   ========================================================= */
(function () {
  'use strict';
  if (window.InflowTag) return;

  var BRAND = '새봄통신';
  /* 첫 줄 꼬리표 판별 — 예) [새봄통신 · KO · /paju] */
  var TAG_HEAD = /^\[[^\]\n]*\s·\s[A-Z]{2,3}(?:-[A-Z0-9]{2,4})?\s·\s\/[^\]\n]*\][ \t]*\n?/;

  function normPath(raw) {
    var s = String(raw == null ? '/' : raw);
    try { s = decodeURIComponent(s); } catch (e) {}
    s = s.replace(/\\/g, '/').replace(/\/{2,}/g, '/');
    s = s.replace(/\/index\.html?$/i, '/');
    s = s.replace(/\.html?$/i, '');
    if (s.length > 1) s = s.replace(/\/+$/, '');
    if (!s) s = '/';
    return s;
  }

  /* 현재 페이지 언어 — 2자리 코드 대문자 (KO / EN / JA …) */
  function langCode() {
    var html = document.documentElement;
    var raw = (html.getAttribute('data-lang') || html.getAttribute('lang') || '');
    var code = String(raw).trim().toLowerCase().split(/[-_]/)[0];
    if (!code) {
      try {
        raw = localStorage.getItem('hellousim-lang') || localStorage.getItem('hu_lang') || '';
        code = String(raw).trim().toLowerCase().split(/[-_]/)[0];
      } catch (e) {}
    }
    return (code || 'ko').toUpperCase();
  }

  function line() {
    return '[' + BRAND + ' · ' + langCode() + ' · ' + normPath(window.location.pathname) + ']';
  }

  /* 본문 첫 줄에 꼬리표를 붙인다 (이미 있으면 지우고 새로 붙임) */
  function apply(text) {
    var s = (text == null) ? '' : String(text);
    s = s.replace(/\r\n?/g, '\n');
    while (TAG_HEAD.test(s)) s = s.replace(TAG_HEAD, '');
    if (!s) return line();
    return line() + '\n' + s;
  }

  function isSms(href) {
    return /^\s*sms:/i.test(String(href == null ? '' : href));
  }

  /* sms:010...?body=... → 본문(body/text)만 꼬리표 붙여 다시 인코딩, 나머지 파라미터는 그대로 */
  function tagHref(href) {
    var s = String(href == null ? '' : href);
    if (!isSms(s)) return href;
    var rest = s.replace(/^\s*sms:\s*/i, '');
    var q = rest.indexOf('?');
    var tel = q === -1 ? rest : rest.slice(0, q);
    var query = q === -1 ? '' : rest.slice(q + 1);
    var bodyRaw = null;
    var others = [];

    if (query) {
      var parts = query.split('&');
      for (var i = 0; i < parts.length; i++) {
        var part = parts[i];
        if (!part) continue;
        var eq = part.indexOf('=');
        var key = eq === -1 ? part : part.slice(0, eq);
        var lk = key.toLowerCase();
        if (lk === 'body' || lk === 'text') {
          if (bodyRaw === null) bodyRaw = eq === -1 ? '' : part.slice(eq + 1);
          continue;
        }
        others.push(part);
      }
    }

    var body = '';
    if (bodyRaw !== null) {
      var spaced = bodyRaw.replace(/\+/g, ' ');
      try { body = decodeURIComponent(spaced); } catch (e) { body = spaced; }
    }

    var out = 'sms:' + tel + '?body=' + encodeURIComponent(apply(body));
    for (var j = 0; j < others.length; j++) out += '&' + others[j];
    return out;
  }

  function tagAnchor(a) {
    if (!a || !a.getAttribute) return;
    var href = a.getAttribute('href');
    if (!isSms(href)) return;
    var next = tagHref(href);
    if (next !== href) a.setAttribute('href', next);
  }

  /* root 안의 모든 sms: 링크에 꼬리표 반영 */
  function decorate(root) {
    var scope = root || document;
    if (!scope || !scope.querySelectorAll) return;
    if (scope.nodeType === 1 && scope.matches && scope.matches('a[href]')) tagAnchor(scope);
    var list = scope.querySelectorAll('a[href]');
    for (var i = 0; i < list.length; i++) {
      if (isSms(list[i].getAttribute('href'))) tagAnchor(list[i]);
    }
  }

  /* 동적으로 바뀌는 sms: href · 언어 속성 변화 감지 */
  function watch() {
    if (!window.MutationObserver || !document.documentElement) return;
    var mo = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'attributes') {
          var t = m.target;
          if (t === document.documentElement) { decorate(document); continue; }
          if (m.attributeName === 'href' && t.tagName === 'A') {
            var h = t.getAttribute('href');
            if (isSms(h)) {
              var n = tagHref(h);
              if (n !== h) t.setAttribute('href', n);
            }
          }
        } else if (m.type === 'childList' && m.addedNodes && m.addedNodes.length) {
          for (var j = 0; j < m.addedNodes.length; j++) {
            var nd = m.addedNodes[j];
            if (nd && nd.nodeType === 1) decorate(nd);
          }
        }
      }
    });
    mo.observe(document.documentElement, {
      childList: true, subtree: true,
      attributes: true, attributeFilter: ['href', 'lang', 'data-lang']
    });
  }

  /* 클릭 직전 한 번 더 확인 — 다른 스크립트가 그 사이 href 를 바꿔도 꼬리표 보장 */
  document.addEventListener('click', function (e) {
    var t = e.target;
    var a = t && t.closest ? t.closest('a[href]') : null;
    if (a && isSms(a.getAttribute('href'))) tagAnchor(a);
  }, true);

  window.InflowTag = {
    brand: BRAND,
    line: line,
    lang: langCode,
    path: function () { return normPath(window.location.pathname); },
    apply: apply,
    href: tagHref,
    decorate: decorate
  };

  function init() { decorate(document); watch(); }
  if (document.readyState === 'loading') {
    init();
    document.addEventListener('DOMContentLoaded', function () { decorate(document); });
  } else {
    init();
  }
})();
