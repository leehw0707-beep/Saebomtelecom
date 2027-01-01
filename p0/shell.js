/* =========================================================
   새봄통신 P0 — shared shell behaviour (2027-01-01)
   header dropdown · mobile menu · share + toast · modal
   · tabs · back-to-top · gate modal · reveal
   ========================================================= */
(function () {
  'use strict';

  var doc = document;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };

  var SHARE_TEXT = '새봄통신에서 필요한 안내를 확인해보세요.';
  var TOAST_OK = '페이지 주소를 복사했어요.';
  var TOAST_FAIL = '주소 복사에 실패했어요. 다시 눌러주세요.';

  /* ---------- header dropdown nav ---------- */
  function closeMenus(except) {
    $$('.nav-item.is-open').forEach(function (li) {
      if (li === except) return;
      li.classList.remove('is-open');
      var b = $('[data-nav-toggle]', li);
      if (b) b.setAttribute('aria-expanded', 'false');
    });
  }
  $$('[data-nav-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var li = btn.closest('.nav-item');
      var open = !li.classList.contains('is-open');
      closeMenus(li);
      li.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });
  doc.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.nav-item.has-menu')) closeMenus(null);
  });

  /* ---------- mobile menu ---------- */
  var navToggle = $('#navToggle');
  var mobilePanel = $('#mobilePanel');
  function setMobile(open) {
    if (!navToggle || !mobilePanel) return;
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    mobilePanel.hidden = !open;
    doc.body.classList.toggle('nav-open', open);
  }
  if (navToggle && mobilePanel) {
    navToggle.addEventListener('click', function () {
      setMobile(mobilePanel.hidden);
    });
    $$('a', mobilePanel).forEach(function (a) {
      a.addEventListener('click', function () { setMobile(false); });
    });
  }

  /* ---------- share button + toast ---------- */
  var shareStatus = $('#shareStatus');
  var toastTimer = null;
  function showToast(msg) {
    if (!shareStatus) return;
    shareStatus.textContent = msg;
    shareStatus.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { shareStatus.classList.remove('is-visible'); }, 2400);
  }
  function canonicalUrl() {
    var c = $('link[rel="canonical"]');
    if (c && c.href) return c.href;
    return location.origin + location.pathname;
  }
  function fallbackCopy(text) {
    return new Promise(function (resolve, reject) {
      try {
        var ta = doc.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-9999px';
        doc.body.appendChild(ta); ta.select();
        var ok = doc.execCommand('copy');
        doc.body.removeChild(ta);
        ok ? resolve() : reject(new Error('execCommand failed'));
      } catch (err) { reject(err); }
    });
  }
  function copyUrl() {
    var url = canonicalUrl();
    var attempt = (navigator.clipboard && navigator.clipboard.writeText)
      ? navigator.clipboard.writeText(url)
      : fallbackCopy(url);
    return Promise.resolve(attempt).catch(function () { return fallbackCopy(url); });
  }
  $$('[data-share]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var data = { title: doc.title, text: SHARE_TEXT, url: canonicalUrl() };
      if (navigator.share && !window.__p0ForceCopy) {
        navigator.share(data).then(function () {
          showToast('공유 창을 열었어요.');
        }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          copyUrl().then(function () { showToast(TOAST_OK); }).catch(function () { showToast(TOAST_FAIL); });
        });
        return;
      }
      copyUrl().then(function () { showToast(TOAST_OK); }).catch(function () { showToast(TOAST_FAIL); });
    });
  });

  /* ---------- generic modal (focus trap · ESC · backdrop) ---------- */
  var modalStack = [];
  function focusables(root) {
    return $$('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', root)
      .filter(function (el) { return el.offsetParent !== null || el === doc.activeElement; });
  }
  function openModal(modal, trigger) {
    if (!modal) return;
    if (modalStack.some(function (m) { return m.modal === modal; })) return;
    modal.hidden = false;
    doc.body.style.overflow = 'hidden';
    modalStack.push({ modal: modal, trigger: trigger || doc.activeElement });
    var first = focusables(modal)[0];
    if (first) setTimeout(function () { first.focus(); }, 30);
  }
  function closeModal(modal) {
    if (!modal) return;
    var idx = -1;
    for (var i = 0; i < modalStack.length; i++) { if (modalStack[i].modal === modal) { idx = i; break; } }
    if (idx === -1) { modal.hidden = true; return; }
    var entry = modalStack.splice(idx, 1)[0];
    modal.hidden = true;
    if (!modalStack.length) doc.body.style.overflow = '';
    if (entry.trigger && entry.trigger.focus) { try { entry.trigger.focus(); } catch (e) {} }
  }
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (modalStack.length) { closeModal(modalStack[modalStack.length - 1].modal); return; }
      if (doc.body.classList.contains('nav-open')) setMobile(false);
      closeMenus(null);
    }
    if (e.key === 'Tab' && modalStack.length) {
      var top = modalStack[modalStack.length - 1].modal;
      var list = focusables(top);
      if (!list.length) return;
      var first = list[0], last = list[list.length - 1];
      if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!top.contains(doc.activeElement)) { e.preventDefault(); first.focus(); }
    }
  });
  doc.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var closer = t.closest('[data-close-modal]');
    if (closer) { closeModal(closer.closest('.modal')); return; }
    if (t.classList && t.classList.contains('modal-backdrop')) { closeModal(t.closest('.modal')); }
  });
  window.P0 = window.P0 || {};
  window.P0.openModal = openModal;
  window.P0.closeModal = closeModal;
  window.P0.showToast = showToast;

  /* ---------- 2-step gate modal ---------- */
  var gate = $('#gateModal');
  function gateStep(n) {
    if (!gate) return;
    $$('[data-gate-step]', gate).forEach(function (s) { s.hidden = s.getAttribute('data-gate-step') !== String(n); });
    var top = $('[data-gate-step="' + n + '"]', gate);
    if (top) {
      var f = focusables(top)[0];
      if (f) setTimeout(function () { f.focus(); }, 30);
    }
  }
  $$('[data-open-gate]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      if (!gate) return;
      gateStep(1);
      openModal(gate, el);
    });
  });
  if (gate) {
    gate.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-gate-no]')) gateStep(2);
      else if (t.closest('[data-gate-yes]')) gateStep('2b');
      else if (t.closest('[data-gate-back]')) gateStep(1);
    });
  }

  /* ---------- generic tabs [data-tabs] ---------- */
  $$('[data-tabs]').forEach(function (scope) {
    var btns = $$('[data-tab]', scope);
    function select(val) {
      btns.forEach(function (b) {
        var on = b.getAttribute('data-tab') === val;
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.setAttribute('tabindex', on ? '0' : '-1');
      });
      $$('[data-tab-panel]', scope).forEach(function (p) {
        p.hidden = p.getAttribute('data-tab-panel') !== val;
      });
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () { select(b.getAttribute('data-tab')); });
      b.addEventListener('keydown', function (e) {
        var i = btns.indexOf(b);
        var dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        var next = btns[(i + dir + btns.length) % btns.length];
        select(next.getAttribute('data-tab')); next.focus();
      });
    });
    var init = scope.querySelector('[data-tab][aria-selected="true"]');
    if (init) select(init.getAttribute('data-tab'));
  });

  /* ---------- hash links → tabs (e.g. /plans header: #panel-kt-post) ----------
     헤더·메뉴의 #panel-* 링크를 누르면 해당 요금제 탭을 켜고 목록으로 스크롤.
     /plans#panel-kt-post 처럼 주소로 바로 들어와도 같은 탭이 열립니다. */
  function tabPanelFor(hash) {
    if (!hash || hash.charAt(0) !== '#' || hash.length < 2) return null;
    var id = hash.slice(1);
    var el = doc.getElementById(id);
    if (el && el.hasAttribute('data-tab-panel')) return el;
    /* 별칭 허용: /plans#kt-post · /plans#panel-kt-post 둘 다 같은 탭 */
    var byVal = doc.querySelector('[data-tab-panel="' + id.replace(/[^a-z0-9-]/gi, '') + '"]');
    if (byVal) return byVal;
    el = doc.getElementById('panel-' + id);
    return (el && el.hasAttribute('data-tab-panel')) ? el : null;
  }
  function syncHashNav(hash) {
    $$('a[data-hash-target]').forEach(function (a) {
      if (a.getAttribute('data-hash-target') === hash) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  function openHashTab(hash, smooth) {
    var panel = tabPanelFor(hash);
    if (!panel) return false;
    var scope = panel.closest('[data-tabs]');
    if (!scope) return false;
    var val = panel.getAttribute('data-tab-panel');
    var btn = scope.querySelector('[data-tab="' + val + '"]');
    if (btn) btn.click();
    syncHashNav(hash);
    var bar = scope.querySelector('.plans-bar') || scope;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    bar.scrollIntoView({ behavior: (smooth && !reduce) ? 'smooth' : 'auto', block: 'start' });
    return true;
  }
  $$('.primary-nav a[href^="#"], .mobile-nav a[href^="#"], .nav-menu a[href^="#"]').forEach(function (a) {
    var hash = a.getAttribute('href');
    if (!tabPanelFor(hash)) return;
    a.setAttribute('data-hash-target', hash);
    a.addEventListener('click', function (e) {
      e.preventDefault();
      if (a.closest('.mobile-panel')) setMobile(false);
      openHashTab(hash, true);
      if (history.replaceState) history.replaceState(null, '', hash);
      else location.hash = hash;
    });
  });
  window.addEventListener('hashchange', function () { openHashTab(location.hash, true); });
  if (location.hash && tabPanelFor(location.hash)) openHashTab(location.hash, false);

  /* ---------- dismissible notice (공지 닫기) ---------- */
  $$('[data-plan-notice]').forEach(function (notice) {
    var closeBtn = $('[data-dismiss-notice]', notice);
    if (closeBtn) closeBtn.addEventListener('click', function () { notice.hidden = true; });
  });

  /* ---------- back-to-top ---------- */
  var topBtn = $('#backToTop');
  if (topBtn) {
    var updateTop = function () {
      var y = window.pageYOffset || doc.documentElement.scrollTop || 0;
      var show = y > 420;
      topBtn.classList.toggle('is-shown', show);
      topBtn.setAttribute('aria-hidden', show ? 'false' : 'true');
      topBtn.setAttribute('tabindex', show ? '0' : '-1');
    };
    window.addEventListener('scroll', updateTop, { passive: true });
    updateTop();
    topBtn.addEventListener('click', function () {
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  /* ---------- reveal on scroll ---------- */
  var reveals = $$('.reveal');
  if (reveals.length) {
    if (!('IntersectionObserver' in window)) {
      reveals.forEach(function (el) { el.classList.add('is-visible'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
      reveals.forEach(function (el) { io.observe(el); });
    }
  }
})();
