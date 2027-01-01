/* =========================================================
   새봄통신 P0 — /faq 2-axis filter (망 × 주제) + instant search
   한/영 동의어 지원: eSIM↔이심, USIM↔유심, MNP↔번호이동 …
   ========================================================= */
(function () {
  'use strict';
  var doc = document;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };

  var root = $('#faqDirectory');
  if (!root) return;
  var items = $$('.faq-item', root);
  var countEl = $('[data-faq-count]', root);
  var emptyEl = $('[data-faq-empty]', root);
  var searchEl = $('[data-faq-search]', root);
  var resetBtn = $('[data-faq-reset]', root);
  var netBtns = $$('[data-faq-net]', root);
  var topicBtns = $$('[data-faq-topic]', root);

  var state = { net: 'all', topic: 'all', q: '' };

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/\s+/g, '').replace(/[\-_·.,/()[\]]/g, '');
  }
  var SYN = {
    esim: ['esim', '이심'],
    'e-sim': ['esim', '이심'],
    이심: ['이심', 'esim'],
    usim: ['usim', '유심'],
    'u-sim': ['usim', '유심'],
    유심: ['유심', 'usim'],
    sim: ['sim', '유심', 'usim'],
    유심칩: ['유심', 'usim'],
    mnp: ['mnp', '번호이동'],
    번호이동: ['번호이동', 'mnp'],
    recharge: ['recharge', '충전'],
    charge: ['charge', '충전'],
    충전: ['충전', 'recharge'],
    cancel: ['cancel', '해지'],
    pause: ['pause', '일시정지', '정지'],
    해지: ['해지', 'cancel'],
    정지: ['정지', '일시정지'],
    일시정지: ['일시정지', '정지'],
    roaming: ['roaming', '로밍'],
    로밍: ['로밍', 'roaming'],
    msafer: ['msafer', '엠세이퍼'],
    엠세이퍼: ['엠세이퍼', 'msafer'],
    face: ['face', '안면인증'],
    안면인증: ['안면인증', 'face'],
    kt: ['kt', 'k망'],
    k망: ['k망', 'kt'],
    lg: ['lg', 'l망', 'lg u+', 'lgu+'],
    l망: ['l망', 'lg'],
    pass: ['pass', '간편인증'],
    간편인증: ['간편인증', 'pass']
  };

  function tokens(q) {
    return String(q || '').trim().split(/\s+/).map(norm).filter(Boolean);
  }
  function matchesSearch(item, toks) {
    if (!toks.length) return true;
    var hay = item.getAttribute('data-search') || '';
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i];
      var variants = SYN[t] || [t];
      var ok = variants.some(function (v) { return hay.indexOf(v) !== -1; });
      if (!ok) return false;
    }
    return true;
  }
  function matchesNet(item, net) {
    var n = item.getAttribute('data-net');
    if (net === 'all') return true;
    if (net === 'common') return n === 'common';
    return n === net || n === 'common';
  }
  function apply() {
    var toks = tokens(state.q);
    var shown = 0;
    items.forEach(function (it) {
      var ok = matchesNet(it, state.net)
        && (state.topic === 'all' || it.getAttribute('data-topic') === state.topic)
        && matchesSearch(it, toks);
      it.hidden = !ok;
      if (ok) shown += 1; else it.open = false;
    });
    if (countEl) countEl.textContent = String(shown);
    if (emptyEl) emptyEl.hidden = shown !== 0;
    $$('.faq-item[open]', root).slice(1).forEach(function (it) { it.open = false; });
  }

  netBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      state.net = b.getAttribute('data-faq-net');
      netBtns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      apply();
    });
  });
  topicBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      state.topic = b.getAttribute('data-faq-topic');
      topicBtns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      apply();
    });
  });
  if (searchEl) {
    searchEl.addEventListener('input', function () {
      state.q = searchEl.value;
      apply();
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      state = { net: 'all', topic: 'all', q: '' };
      netBtns.forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-faq-net') === 'all' ? 'true' : 'false'); });
      topicBtns.forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-faq-topic') === 'all' ? 'true' : 'false'); });
      if (searchEl) searchEl.value = '';
      apply();
    });
  }

  /* exclusive accordion (한 번에 하나만) */
  items.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) items.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  apply();
})();
