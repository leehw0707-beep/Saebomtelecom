/* =========================================================
   새봄통신 — 실시간 상담(Channel.io) 로더·부트 + 3버튼 플로팅 독 동작
   2027-01-01 Step 3
   · window.ChannelIO 로더 + boot (pluginKey 2bf04a14-…, brand: saebom)
   · [data-ch-open] 을 누르면 ChannelIO('showMessenger')
   · 부트가 안 되면(점검·차단·스크립트 차단) 3초까지 기다렸다가
     카카오톡 상담으로 안전하게 넘기고 안내 문구를 띄운다 (죽은 버튼 방지)
   · 레거시 페이지의 #ch-custom-launcher.ch-dock 은 스크롤 시 나타나고
     모바일 하단바(.mobile-bar) 위로 자동으로 올라간다.
   ========================================================= */
(function () {
  'use strict';
  var PLUGIN_KEY = '2bf04a14-edb0-441d-9606-b6f98138f238';
  var KAKAO_URL = 'https://pf.kakao.com/_DBGeX/chat';
  var doc = document;

  if (window.__sbChat) return;

  window.__chBooted = false;
  window.__sbChat = { state: 'loading', booted: false };

  function setState(st) {
    window.__sbChat.state = st;
    window.__chBooted = (st === 'ready');
  }

  function injectPlugin() {
    if (window.ChannelIO) return;
    var w = window;
    var ch = function () { ch.c(arguments); };
    ch.q = [];
    ch.c = function (args) { ch.q.push(args); };
    w.ChannelIO = ch;
    var s = doc.createElement('script');
    s.async = true;
    s.src = 'https://cdn.channel.io/plugin/ch-plugin-web.js';
    s.onerror = function () { setState('failed'); };
    var x = doc.getElementsByTagName('script')[0];
    if (x && x.parentNode) x.parentNode.insertBefore(s, x);
    else (doc.head || doc.documentElement).appendChild(s);
  }

  function boot() {
    if (window.__sbChat.booted) return;
    window.__sbChat.booted = true;
    injectPlugin();
    try {
      window.ChannelIO('boot', {
        pluginKey: PLUGIN_KEY,
        language: 'ko',
        hideChannelButtonOnBoot: true,
        profile: { brand: 'saebom' }
      }, function (err) {
        if (!err) setState('ready');
        else setState('failed');
      });
    } catch (e) {
      setState('failed');
    }
  }

  /* ---------- 안내 토스트 ---------- */
  var toastTimer = null;
  function toast(msg) {
    if (!doc.body) return;
    var el = doc.getElementById('chFallbackToast');
    if (!el) {
      el = doc.createElement('div');
      el.id = 'chFallbackToast';
      el.className = 'ch-fallback-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      doc.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-visible'); }, 3600);
  }

  function fallbackKakao() {
    try { window.open(KAKAO_URL, '_blank', 'noopener'); } catch (e) {}
    toast('실시간 상담 연결이 지연되어 카카오톡 상담으로 연결했어요.');
  }

  function showMessenger() {
    try { window.ChannelIO('showMessenger'); return true; } catch (e) { return false; }
  }

  /* ---------- 바로 상담 열기 ---------- */
  var waiting = null;
  function openChat() {
    if (window.__chBooted && window.ChannelIO && showMessenger()) return;
    if (waiting) return;
    if (window.__sbChat.state === 'loading') {
      var tries = 0;
      waiting = setInterval(function () {
        tries += 1;
        if (window.__chBooted && window.ChannelIO) {
          clearInterval(waiting); waiting = null;
          if (!showMessenger()) fallbackKakao();
          return;
        }
        if (window.__sbChat.state === 'failed' || tries >= 12) {
          clearInterval(waiting); waiting = null;
          fallbackKakao();
        }
      }, 250);
      return;
    }
    fallbackKakao();
  }

  doc.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var trigger = t.closest('[data-ch-open]');
    if (!trigger) {
      /* 레거시: 다른 스크립트가 #ch-custom-launcher.click() 을 부를 때도 열리게 */
      var dock = t.closest('#ch-custom-launcher');
      if (dock && !t.closest('a,button,[data-ch-open]')) trigger = dock;
    }
    if (!trigger) return;
    if (e.preventDefault) e.preventDefault();
    openChat();
  }, true);

  /* ---------- 레거시 플로팅 독: 스크롤 시 표시 + 모바일 하단바 위로 ---------- */
  function initDock() {
    var b = doc.getElementById('ch-custom-launcher');
    if (!b || !b.classList.contains('ch-dock')) return;
    function fit() {
      var h = 0;
      var bars = doc.querySelectorAll('.mobile-bar,.sticky-cta');
      for (var i = 0; i < bars.length; i++) {
        var cs = window.getComputedStyle(bars[i]);
        var r = bars[i].getBoundingClientRect();
        if (cs.display !== 'none' && cs.visibility !== 'hidden' && cs.position === 'fixed' && r.height > 0 && Math.abs(parseFloat(cs.bottom || '0')) < 1) {
          h = Math.max(h, r.height);
        }
      }
      b.style.bottom = 'calc(' + (h > 0 ? h + 12 : 24) + 'px + env(safe-area-inset-bottom, 0px))';
      var y = window.pageYOffset || doc.documentElement.scrollTop || window.scrollY || 0;
      b.classList.toggle('is-shown', y > 40);
    }
    fit();
    setTimeout(fit, 400); setTimeout(fit, 1200); setTimeout(fit, 2500);
    window.addEventListener('resize', fit);
    window.addEventListener('scroll', fit, { passive: true });
  }

  function init() { boot(); initDock(); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();
