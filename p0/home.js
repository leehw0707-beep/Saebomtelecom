/* =========================================================
   새봄통신 P0 — Home behaviour
   75-center ticker · PLAN RADAR · SMART MATCH · FAQ accordion
   · old hash alias (#apply?plan=) → /visit?plan=
   ========================================================= */
(function () {
  'use strict';
  var doc = document;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };

  /* ---------- ① legacy hash compatibility (/old pages → /#apply?plan=…) ---------- */
  function handleApplyHash() {
    var raw = location.hash || '';
    if (raw.indexOf('#apply') !== 0) return;
    var decoded = raw;
    try { decoded = decodeURIComponent(raw); } catch (e) {}
    var m = decoded.match(/plan=([^&]+)/);
    var plan = m ? m[1] : '';
    var name = plan.split(' · ')[0].trim();
    var target = '/visit' + (name ? '?plan=' + encodeURIComponent(name) : '') + '#reservation';
    location.replace(target);
  }
  handleApplyHash();
  window.addEventListener('hashchange', handleApplyHash);

  /* ---------- ② 75-center ticker (duplicate group for seamless loop) ---------- */
  var tickerTrack = $('[data-ticker-track]');
  if (tickerTrack) {
    var group = $('.ticker-group', tickerTrack);
    if (group) {
      $$('a', tickerTrack).forEach(function (a) { a.setAttribute('tabindex', '-1'); });
      var clone = group.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      tickerTrack.appendChild(clone);
    }
  }

  /* ---------- ③ PLAN RADAR ---------- */
  var radar = $('#plan-radar');
  if (radar) {
    var tabs = $$('[data-plan-tab]', radar);
    var cards = $$('.pr-card', radar);
    var pagerEl = $('[data-plan-pager]', radar);
    var prevBtn = $('[data-plan-prev]', radar);
    var nextBtn = $('[data-plan-next]', radar);
    var activeTab = tabs.length ? tabs[0].getAttribute('data-plan-tab') : '';
    var page = 0;

    function pageSize() { return (window.matchMedia && window.matchMedia('(max-width: 760px)').matches) ? 1 : 2; }
    function tabCards() { return cards.filter(function (c) { return c.getAttribute('data-plan-group') === activeTab; }); }
    function render() {
      var list = tabCards();
      var size = pageSize();
      var pages = Math.max(1, Math.ceil(list.length / size));
      if (page >= pages) page = 0;
      if (page < 0) page = pages - 1;
      cards.forEach(function (c) { c.hidden = true; });
      var start = page * size;
      list.slice(start, start + size).forEach(function (c) { c.hidden = false; });
      var from = list.length ? start + 1 : 0;
      var to = Math.min(list.length, start + size);
      if (pagerEl) pagerEl.textContent = from + '–' + to + ' / ' + list.length;
      var multi = pages > 1;
      if (prevBtn) prevBtn.disabled = !multi;
      if (nextBtn) nextBtn.disabled = !multi;
    }
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        activeTab = tab.getAttribute('data-plan-tab');
        page = 0;
        tabs.forEach(function (t) { t.setAttribute('aria-selected', t === tab ? 'true' : 'false'); });
        render();
      });
    });
    if (prevBtn) prevBtn.addEventListener('click', function () { page -= 1; render(); });
    if (nextBtn) nextBtn.addEventListener('click', function () { page += 1; render(); });
    window.addEventListener('resize', function () { render(); });

    /* touch swipe on mobile */
    var track = $('.plan-track', radar);
    if (track) {
      var sx = 0, sy = 0, tracking = false;
      track.addEventListener('touchstart', function (e) {
        if (!e.touches || e.touches.length !== 1) return;
        sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true;
      }, { passive: true });
      track.addEventListener('touchend', function (e) {
        if (!tracking) return; tracking = false;
        var t = e.changedTouches && e.changedTouches[0];
        if (!t) return;
        var dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          page += dx < 0 ? 1 : -1; render();
        }
      }, { passive: true });
    }
    render();
  }

  /* ---------- plan notice dismiss ---------- */
  var notice = $('[data-plan-notice]');
  if (notice) {
    var closeBtn = $('[data-dismiss-notice]', notice);
    if (closeBtn) closeBtn.addEventListener('click', function () { notice.hidden = true; });
  }

  /* ---------- ④ SMART MATCH ---------- */
  var dataEl = $('#planData');
  var match = $('#match');
  if (dataEl && match) {
    var PLANS = [];
    try { PLANS = JSON.parse(dataEl.textContent || '[]'); } catch (e) { PLANS = []; }
    var state = { cat: 'mid', pay: 'pre', net: 'kt' };
    var NET_LABEL = { kt: 'KT망', lg: 'LG U+망' };
    var PAY_LABEL = { pre: '선불', post: '후불' };
    var CAT_RANK = { basic: 0, mid: 1, large: 2 };
    var priceOf = function (p) { return parseInt(String(p.price).replace(/[^0-9]/g, ''), 10) || 0; };
    /* 상세 페이지가 없는 요금제는 p.url 로 보내고, 없으면 slug 경로(/plans/{slug}/)로 보낸다 */
    var planUrl = function (p) { return p.url || ('/plans/' + p.slug + '/'); };
    var isFeatured = function (p) { return p.badge === '인기' || p.badge === '가장 많이 문의'; };
    var hasBonus = function (p) { return (p.net === 'kt' && p.type === 'post' && /\+10GB/.test(p.specs[0][1])); };

    function pickPlans(st) {
      var pool = PLANS.filter(function (p) { return p.net === st.net && p.type === st.pay; });
      if (!pool.length) pool = PLANS.slice();
      var exact = pool.filter(function (p) { return p.cat === st.cat; });
      var primaryPool = exact.length ? exact : pool;
      if (!exact.length) {
        /* nearest category by distance then lowest diff */
        var want = CAT_RANK[st.cat];
        primaryPool = pool.slice().sort(function (a, b) {
          return Math.abs(CAT_RANK[a.cat] - want) - Math.abs(CAT_RANK[b.cat] - want);
        });
        var nearest = Math.abs(CAT_RANK[primaryPool[0].cat] - want);
        primaryPool = primaryPool.filter(function (p) { return Math.abs(CAT_RANK[p.cat] - want) === nearest; });
      }
      var sorted;
      if (st.cat === 'large') {
        sorted = primaryPool.slice().sort(function (a, b) { return priceOf(b) - priceOf(a); });
      } else {
        sorted = primaryPool.slice().sort(function (a, b) {
          var fa = isFeatured(a) ? 0 : 1, fb = isFeatured(b) ? 0 : 1;
          if (fa !== fb) return fa - fb;
          return priceOf(a) - priceOf(b);
        });
      }
      var primary = sorted[0];
      var rest = pool.filter(function (p) { return p !== primary; }).sort(function (a, b) {
        return Math.abs(CAT_RANK[a.cat] - CAT_RANK[primary.cat]) - Math.abs(CAT_RANK[b.cat] - CAT_RANK[primary.cat])
          || Math.abs(priceOf(a) - priceOf(primary)) - Math.abs(priceOf(b) - priceOf(primary));
      });
      return { primary: primary, alts: rest.slice(0, 2) };
    }

    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
    var fmt = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };

    function renderMatch() {
      var res = pickPlans(state);
      var p = res.primary;
      if (!p) return;
      var nameEl = $('[data-fr-name]', match);
      var chipEl = $('[data-fr-chip]', match);
      var priceEl = $('[data-fr-price]', match);
      var periodEl = $('[data-fr-period]', match);
      var dataEl2 = $('[data-fr-data]', match);
      var voiceEl = $('[data-fr-voice]', match);
      var smsEl = $('[data-fr-sms]', match);
      var descEl = $('[data-fr-desc]', match);
      var bonusEl = $('[data-fr-bonus]', match);
      var altsEl = $('[data-fr-alts]', match);
      var moreEl = $('[data-fr-more]', match);
      var smsBtn = $('[data-fr-smsbtn]', match);
      var priceNum = priceOf(p);
      if (nameEl) nameEl.textContent = p.name;
      if (chipEl) { chipEl.textContent = NET_LABEL[p.net] + ' · ' + PAY_LABEL[p.type]; chipEl.className = 'chip ' + (p.net === 'kt' ? 'chip-kt' : 'chip-lg'); }
      if (priceEl) priceEl.textContent = fmt(priceNum);
      if (periodEl) periodEl.textContent = p.period;
      if (dataEl2) dataEl2.textContent = p.specs[0][1];
      if (voiceEl) voiceEl.textContent = p.specs[1][1];
      if (smsEl) smsEl.textContent = p.specs[2][1];
      if (descEl) descEl.textContent = p.forx + ' — 이런 분께 잘 맞는 요금제입니다.';
      if (bonusEl) bonusEl.hidden = !hasBonus(p);
      if (moreEl) moreEl.setAttribute('href', planUrl(p));
      if (altsEl) {
        altsEl.innerHTML = res.alts.map(function (a) {
          return '<a class="fr-alt" href="' + esc(planUrl(a)) + '"><span>' + esc(a.name) + '</span><b>' + esc(a.price) + '원</b></a>';
        }).join('');
      }
      if (smsBtn) {
        var body = [
          '스마트 매칭 결과를 문의드립니다.',
          '요금제: ' + p.name + ' (' + fmt(priceNum) + '원' + p.period + ')',
          '통신망: ' + NET_LABEL[p.net] + ' · ' + PAY_LABEL[p.type],
          '데이터: ' + p.specs[0][1] + ' / 통화: ' + p.specs[1][1] + ' / 문자: ' + p.specs[2][1],
          '한 줄: ' + p.forx,
          '상세: https://saebomtelecom.pages.dev' + planUrl(p)
        ].join('\n');
        var href = 'sms:01077034456?body=' + encodeURIComponent(body);
        smsBtn.setAttribute('href', href);
        if (window.InflowTag) window.InflowTag.decorate(smsBtn);
      }
    }
    $$('.mq-opt', match).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var q = btn.getAttribute('data-q');
        var v = btn.getAttribute('data-v');
        state[q] = v;
        $$('.mq-opt[data-q="' + q + '"]', match).forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        renderMatch();
      });
    });
    /* initial pressed state from HTML defaults */
    $$('.mq-opt', match).forEach(function (b) {
      if (state[b.getAttribute('data-q')] === b.getAttribute('data-v')) b.setAttribute('aria-pressed', 'true');
    });
    renderMatch();
  }

  /* ---------- ⑤ home FAQ exclusive accordion (fallback for browsers without details[name]) ---------- */
  var homeFaqItems = $$('.hfaq-item');
  homeFaqItems.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) homeFaqItems.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });
})();

/* =========================================================
   ⑥ HERO 오늘 라이브 바 (2027-01-02) — 한국 시간(Asia/Seoul) 기준
   08:00~21:50 접수 중 · 00:00~07:59 시작 전 · 21:50~23:59 마감
   ========================================================= */
(function () {
  var box = document.querySelector('[data-hero-live]');
  if (!box) return;
  var stateEl = document.getElementById('hlState');
  var leftWrap = box.querySelector('.hl-left');
  var subText = document.getElementById('hlSubText');
  var subBase = '신규 매일 08:00~21:50 · 번호이동 월~토 10:00~19:50';
  var OPEN = 8 * 60;        // 08:00
  var CLOSE = 21 * 60 + 50; // 21:50
  var seoulFmt = null;
  try {
    seoulFmt = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Seoul', hourCycle: 'h23',
      hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short'
    });
  } catch (e) { seoulFmt = null; }

  function seoulNow() {
    if (seoulFmt) {
      var p = {};
      seoulFmt.formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
      var h = parseInt(p.hour, 10) % 24;
      return { min: h * 60 + parseInt(p.minute, 10) + parseInt(p.second, 10) / 60, day: p.weekday };
    }
    var d = new Date();
    return { min: d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60, day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()] };
  }
  function dur(m) {
    m = Math.max(0, Math.floor(m));
    var h = Math.floor(m / 60), r = m % 60;
    return h ? h + '시간 ' + r + '분' : r + '분';
  }
  function tick() {
    var now = seoulNow(), m = now.min;
    if (m >= OPEN && m < CLOSE) {
      box.dataset.state = 'open';
      stateEl.textContent = '오늘 신규 개통 접수 중';
      leftWrap.hidden = false;
      leftWrap.innerHTML = '마감까지 <b id="hlLeft">' + dur(CLOSE - m) + '</b> 남음';
    } else if (m < OPEN) {
      box.dataset.state = 'soon';
      stateEl.textContent = '오늘 오전 8시 신규 접수 시작';
      leftWrap.hidden = false;
      leftWrap.innerHTML = '시작까지 <b id="hlLeft">' + dur(OPEN - m) + '</b>';
    } else {
      box.dataset.state = 'closed';
      stateEl.textContent = '오늘 신규 접수 마감 — 내일 08:00 재개';
      leftWrap.hidden = true;
      leftWrap.innerHTML = '';
    }
    if (subText) subText.textContent = subBase + (now.day === 'Sun' ? ' (오늘 일요일은 신규만)' : '');
  }
  tick();
  setInterval(tick, 30000);
})();
