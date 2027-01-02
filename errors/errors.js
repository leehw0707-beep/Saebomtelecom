/* =========================================================
   새봄통신 — 오류 문구 해결 사전 17종 (/errors/) 스크립트
   2027-01-02 · 전화번호·sms 없이 카카오톡·셀프개통만 사용
   · 헤더 스크롤 상태 / 모바일 메뉴 토글 / 모바일 하단바 표시
   · 허브(/errors/) 5단계 탭 필터 (?없이 동작 — JS 없으면 묶음 그대로 보임)
   ========================================================= */
(function () {
  'use strict';

  /* ---------- 헤더 스크롤 · 모바일 하단바 ---------- */
  var header = document.getElementById('siteHeader');
  var bar = document.getElementById('mobileBar');
  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    if (header) header.classList.toggle('is-scrolled', y > 8);
    if (bar) bar.classList.toggle('is-visible', y > 240);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 모바일 메뉴 ---------- */
  var toggle = document.getElementById('navToggle');
  var menu = document.getElementById('mobileMenu');
  if (toggle && menu) {
    var backdrop = null;
    var isOpen = function () { return toggle.getAttribute('aria-expanded') === 'true'; };
    var ensureBackdrop = function () {
      if (backdrop) return backdrop;
      backdrop = document.createElement('div');
      backdrop.className = 'mm-backdrop';
      backdrop.hidden = true;
      document.body.appendChild(backdrop);
      backdrop.addEventListener('click', function () { close(false); });
      return backdrop;
    };
    var open = function () {
      menu.hidden = false;
      menu.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', '메뉴 닫기');
      document.body.classList.add('menu-open');
      ensureBackdrop().hidden = false;
    };
    var close = function (returnFocus) {
      if (!isOpen()) return;
      menu.classList.remove('is-open');
      menu.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', '메뉴 열기');
      document.body.classList.remove('menu-open');
      if (backdrop) backdrop.hidden = true;
      if (returnFocus) toggle.focus();
    };
    toggle.addEventListener('click', function () { if (isOpen()) close(false); else open(); });
    menu.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a') : null;
      if (a) close(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) close(true);
    });
  }

  /* ---------- 허브: 5단계 탭 필터 ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.err-tab[data-stage]'));
  if (!tabs.length) return;
  var groups = Array.prototype.slice.call(document.querySelectorAll('.err-group[data-stage]'));
  var countEl = document.getElementById('errCount');
  var total = 0;
  groups.forEach(function (g) {
    total += g.querySelectorAll('.err-card').length;
  });

  function paint(stage, doScroll) {
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-stage') === stage;
      t.classList.toggle('is-active', on);
      if (on) t.setAttribute('aria-current', 'true');
      else t.removeAttribute('aria-current');
    });
    var shown = 0;
    groups.forEach(function (g) {
      var on = stage === 'all' || g.getAttribute('data-stage') === stage;
      g.hidden = !on;
      if (on) shown += g.querySelectorAll('.err-card').length;
    });
    if (countEl) {
      countEl.innerHTML = '<b>' + shown + '</b>개 표시 중 · 전체 <b>' + total + '</b>개';
    }
    if (doScroll) {
      var find = document.getElementById('find');
      if (find && find.scrollIntoView) find.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  tabs.forEach(function (t) {
    t.addEventListener('click', function (e) {
      var stage = t.getAttribute('data-stage');
      e.preventDefault();
      paint(stage, false);
      var find = document.getElementById('find');
      if (find && find.scrollIntoView) find.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (window.history && window.history.replaceState) {
        var hash = stage === 'all' ? '#find' : '#stage-' + stage;
        window.history.replaceState(null, '', hash);
      }
    });
  });

  /* 첫 진입 해시(#stage-auth 등)면 해당 단계만 */
  var m = /^#stage-([a-z]+)$/.exec(window.location.hash || '');
  if (m) {
    var ok = tabs.some(function (t) { return t.getAttribute('data-stage') === m[1]; });
    if (ok) paint(m[1], false);
  }
})();
