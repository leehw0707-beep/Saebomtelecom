/* =========================================================
   새봄통신 — 4단계 진행 체크 바 (2027-01-01 Step 3)
   ① 조건 확인 → ② 유심 준비 → ③ 개통 → ④ 첫 충전
   · 페이지가 밝힌 현재 단계(data-step-current)까지 ✓, 현재 단계는 BRG(#0B3B2E) 강조
   · 단계를 누르면 그 단계가 '지금 있는 곳'이 되고,
     '여기서 막혔어요' 문자에 그 단계 이름이 그대로 들어간다.
     예) [새봄통신 · KO · /usim] / 여기서 막혔어요 — ② 유심 준비 단계에서 막혔어요.
   · 문자 링크에는 inflow-tag.js 와 같은 [브랜드 · 언어 · 경로] 꼬리표를 붙인다.
   ========================================================= */
(function () {
  'use strict';
  var doc = document;
  var bar = doc.querySelector('[data-stepbar]');
  if (!bar) return;

  var items = Array.prototype.slice.call(bar.querySelectorAll('[data-step-item]'));
  if (!items.length) return;

  var steps = items.map(function (btn, i) {
    return {
      id: String(btn.getAttribute('data-step-item') || (i + 1)),
      name: btn.getAttribute('data-step-name') || ('STEP ' + (i + 1))
    };
  });
  var CIRCLE = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨'];
  var nowEl = doc.querySelector('[data-step-now]');
  var stuck = doc.querySelector('[data-step-stuck]');
  var stuckLabel = doc.querySelector('[data-step-stuck-label]');
  var PHONE = '01077034456';

  function idxOf(id) {
    for (var i = 0; i < steps.length; i++) if (steps[i].id === id) return i;
    return 0;
  }
  function title(i) { return (CIRCLE[i] || String(i + 1)) + ' ' + steps[i].name; }

  function smsHref(i) {
    var body = '여기서 막혔어요 — ' + title(i) + ' 단계에서 막혔어요.\n' +
      '이름:\n연락처:\n통신망(KT/LG):\n안 되는 화면·문구:\n';
    var raw = 'sms:' + PHONE + '?body=' + encodeURIComponent(body);
    if (window.InflowTag && window.InflowTag.href) {
      try { return window.InflowTag.href(raw); } catch (e) {}
    }
    return raw;
  }

  var cur = idxOf(String(bar.getAttribute('data-step-current') || '1'));

  function render() {
    items.forEach(function (btn, i) {
      var li = btn.parentNode;
      var num = btn.querySelector('.sb-num');
      var done = i < cur;
      var on = i === cur;
      btn.classList.toggle('is-done', done);
      btn.classList.toggle('is-current', on);
      if (li && li.classList) {
        li.classList.toggle('is-done', done);
        li.classList.toggle('is-current', on);
      }
      if (num) num.textContent = done ? '✓' : String(i + 1);
      if (on) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
    });
    if (nowEl) nowEl.textContent = title(cur);
    if (stuckLabel) stuckLabel.textContent = title(cur);
    if (stuck) stuck.setAttribute('href', smsHref(cur));
  }

  items.forEach(function (btn, i) {
    btn.addEventListener('click', function () {
      cur = i;
      render();
    });
  });

  render();
})();
