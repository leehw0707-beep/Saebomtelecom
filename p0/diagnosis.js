/* =========================================================
   새봄통신 — 7문항 정밀 자가진단 (2027-01-01 Step 3)
   /diagnosis
   · 7문항(미납 이력 · 유심/eSIM · 데이터 · 납부 · 번호이동 · 개통 장소 · 신분증)을
     하나씩 고르면 → 통신망 + 추천 요금제 1개 + 개통 경로 + 진행 체크리스트
   · 결과 문자 링크에는 inflow-tag.js 가 [새봄통신 · KO · /diagnosis] 를 붙인다
   ========================================================= */
(function () {
  'use strict';
  var doc = document;
  var root = doc.querySelector('[data-dg]');
  if (!root) return;

  var dataEl = doc.getElementById('dgPlanData');
  var PLANS = [];
  try { PLANS = JSON.parse((dataEl && dataEl.textContent) || '[]'); } catch (e) { PLANS = []; }

  var steps = Array.prototype.slice.call(root.querySelectorAll('[data-dg-step]'));
  var nowEl = root.querySelector('[data-dg-now]');
  var barEl = root.querySelector('[data-dg-bar]');
  var progressEl = root.querySelector('.dg-progress');
  var backBtn = root.querySelector('[data-dg-back]');
  var restartBtn = root.querySelector('[data-dg-restart]');
  var tipEl = root.querySelector('[data-dg-tip]');
  var resultEl = root.querySelector('[data-dg-result]');
  var TOTAL = steps.length;          /* 7 */
  var state = {};
  var idx = 0;                       /* 0-based */

  var NET_LABEL = { kt: 'KT망', lg: 'LG U+망' };
  var PAY_LABEL = { pre: '선불', post: '후불' };
  var CAT_LABEL = { basic: '가볍게', mid: '적당히', large: '넉넉히' };
  var ROUTE_LABEL = { online: '온라인 셀프개통', visit: '가까운 지점 방문 개통' };
  var CAT_RANK = { basic: 0, mid: 1, large: 2 };

  function priceOf(p) { return parseInt(String(p.price).replace(/[^0-9]/g, ''), 10) || 0; }
  /* 상세 페이지가 없는 요금제는 p.url 로 보내고, 없으면 slug 경로(/plans/{slug}/)로 보낸다 */
  function planUrl(p) { return p.url || ('/plans/' + p.slug + '/'); }
  function isFeatured(p) { return p.badge === '인기' || p.badge === '가장 많이 문의'; }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  function pickPlan(net, pay, cat) {
    var pool = PLANS.filter(function (p) { return p.net === net && p.type === pay; });
    if (!pool.length) pool = PLANS.filter(function (p) { return p.net === net; });
    if (!pool.length) pool = PLANS.slice();
    var exact = pool.filter(function (p) { return p.cat === cat; });
    var primaryPool;
    if (exact.length) primaryPool = exact;
    else {
      var want = CAT_RANK[cat];
      var sorted = pool.slice().sort(function (a, b) {
        return Math.abs(CAT_RANK[a.cat] - want) - Math.abs(CAT_RANK[b.cat] - want);
      });
      var nearest = Math.abs(CAT_RANK[sorted[0].cat] - want);
      primaryPool = pool.filter(function (p) { return Math.abs(CAT_RANK[p.cat] - want) === nearest; });
    }
    var list = primaryPool.slice().sort(function (a, b) {
      if (exact.length && cat === 'large') return priceOf(b) - priceOf(a);
      var fa = isFeatured(a) ? 0 : 1, fb = isFeatured(b) ? 0 : 1;
      if (fa !== fb) return fa - fb;
      return priceOf(a) - priceOf(b);
    });
    return list[0] || null;
  }

  function build(s) {
    var list = [];   /* {t: text, warn: bool} */
    var net;
    if (s.q2 === 'esim') net = 'lg';
    else if (s.q2 === 'kt') net = (s.q1 === 'yes') ? 'lg' : 'kt';
    else if (s.q2 === 'lg') net = 'lg';
    else net = (s.q1 === 'yes') ? 'lg' : 'kt';

    var route = (s.q7 === 'special') ? 'visit' : s.q6;
    if (s.q7 === 'notready' && route === 'online') route = 'visit';
    var pay = s.q4;
    var cat = s.q3;
    var plan = pickPlan(net, pay, cat);

    /* 1) 통신망 */
    if (s.q1 === 'yes' && s.q2 === 'kt') {
      list.push({ warn: true, t: 'KT망 연체 이력이 있으면 KT 유심으로는 개통이 막힐 수 있어요. LG U+망 유심(모두의 유심 원칩)으로 바꾸는 편이 빨라요.' });
      list.push({ t: '그래서 통신망은 <b>LG U+망</b>으로 추천해요.' });
    } else if (s.q1 === 'yes') {
      list.push({ t: 'KT망 연체 이력이 있으면 KT망 유심은 막힐 수 있어요 → <b>LG U+망</b>으로 진행하세요.' });
    } else if (s.q2 === 'esim') {
      list.push({ warn: true, t: 'eSIM은 <b>L망(LG U+)</b>에서만 지원돼요. 쓰는 휴대폰에서 *#06#을 눌러 EID가 나오는지 먼저 확인하세요.' });
    } else if (s.q2 === 'lg') {
      list.push({ t: '가진 유심이 LG U+망이에요 → <b>LG U+망</b>으로 골랐어요.' });
    } else if (s.q2 === 'kt') {
      list.push({ t: '가진 유심이 KT망이에요 → <b>KT망</b>으로 골랐어요.' });
    } else {
      list.push({ t: '미납·연체 이력이 없어 <b>KT망</b>으로 골랐어요. (KT망 후불 제휴는 24개월간 매월 +10GB 혜택이 있어요)' });
    }

    /* 2) 유심·eSIM */
    if (s.q2 === 'kt' && net === 'lg') {
      list.push({ warn: true, t: 'KT 바로유심은 LG U+망에 쓸 수 없어요. <b>모두의 유심 원칩(LG U+망)</b>을 준비하세요.' });
    } else if (s.q2 === 'kt' && net === 'kt') {
      list.push({ t: '가진 <b>KT 바로유심</b> 그대로 진행할 수 있어요.' });
    } else if (s.q2 === 'lg' && net === 'lg') {
      list.push({ t: '가진 <b>모두의 유심 원칩</b> 그대로 진행할 수 있어요.' });
    } else if (s.q2 === 'esim') {
      list.push({ t: 'eSIM 발급비 2,750원 · 지원 휴대폰 확인 → /esim' });
    } else if (s.q2 === 'none') {
      list.push({ t: (net === 'kt')
        ? '유심이 아직 없어요 → <b>KT 바로유심</b>을 먼저 구매하세요. 편의점 CU·GS25·이마트24 또는 택배 주문.'
        : '유심이 아직 없어요 → <b>모두의 유심 원칩</b>을 먼저 구매하세요. 이마트24·스토리웨이 또는 택배 주문.' });
    }

    /* 3) 개통 방법 */
    if (s.q7 === 'special') {
      list.push({ warn: true, t: '외국인·미성년자·법인은 온라인 셀프개통이 제한돼요 → <b>방문 예약</b>으로 진행하세요. 외국인은 180일 안에 신규 1회선(해지 포함)까지 가능해요.' });
    } else if (s.q7 === 'notready') {
      list.push({ warn: true, t: '실물 신분증과 본인 명의 휴대폰(간편인증)이 먼저 필요해요. 준비되면 그때 개통을 시작하세요.' });
    }
    if (route === 'online') {
      list.push({ t: '개통 방법 → <b>온라인 13단계 셀프개통</b>. 안면인증 + 간편인증, 준비물은 유심·신분증·본인 명의 휴대폰 3가지예요.' });
    } else {
      list.push({ t: '개통 방법 → <b>가까운 지점 방문 개통</b>. 전국 75곳, 예약 후 방문하면 유심·신분증으로 같이 진행해요.' });
    }

    /* 4) 번호 */
    if (s.q5 === 'move') {
      list.push({ t: '번호이동 → 기존 번호 그대로 사용, 접수는 <b>월~토 10:00~19:50</b>이에요.' });
      if (s.q1 === 'yes') list.push({ warn: true, t: '기존 회선에 미납이 있으면 번호이동이 막힐 수 있어요. 그때는 새 번호(신규)로 진행해야 할 수 있어요.' });
    } else {
      list.push({ t: '새 번호(신규) → 접수는 <b>매일 08:00~21:50</b>이에요.' });
    }

    /* 5) 납부·첫 충전 */
    if (pay === 'pre') {
      list.push({ t: '선불은 <b>개통 당일 기본료 이상 첫 충전</b>이 꼭 필요해요. 잔액 0원이면 발신 정지 → 15일 수신 종료 → 45일 직권해지예요.' });
    } else {
      list.push({ t: '후불은 사용한 만큼 매월 납부해요. 첫 달은 개통일 기준 일할 계산이에요.' });
    }
    if (net === 'kt' && pay === 'post' && plan && /\+10GB/.test(plan.specs[0][1])) {
      list.push({ t: 'K망 후불 제휴 24개월 혜택 → 매월 +10GB가 더 붙어요 (' + plan.specs[0][1] + ').' });
    }

    return { net: net, pay: pay, cat: cat, route: route, plan: plan, list: list };
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function renderResult() {
    var r = build(state);
    var p = r.plan;
    var q = function (sel) { return resultEl.querySelector(sel); };

    q('[data-dg-r-route]').textContent = ROUTE_LABEL[r.route];
    q('[data-dg-r-title]').innerHTML = NET_LABEL[r.net] + ' · ' + PAY_LABEL[r.pay] + ' · ' + esc(ROUTE_LABEL[r.route]) + '이 딱 맞아요';
    q('[data-dg-r-sub]').textContent = '7문항 답변을 기준으로 통신망·요금제·개통 경로를 하나로 정리했어요.';

    var listEl = q('[data-dg-r-list]');
    listEl.innerHTML = r.list.map(function (x) {
      return '<li' + (x.warn ? ' class="is-warn"' : '') + '>' + x.t + '</li>';
    }).join('');

    if (p) {
      q('[data-dg-r-plan]').textContent = p.name;
      q('[data-dg-r-price]').textContent = fmt(priceOf(p)) + '원';
      q('[data-dg-r-period]').textContent = p.period;
      q('[data-dg-r-data]').textContent = p.specs[0][1];
      q('[data-dg-r-voice]').textContent = p.specs[1][1];
      q('[data-dg-r-smsspec]').textContent = p.specs[2][1];
      q('[data-dg-r-forx]').textContent = '이런 분께: ' + p.forx + (p.badge ? ' · ' + p.badge : '');
      var pay = q('[data-dg-r-pay]');
      if (pay) pay.innerHTML = (r.pay === 'pre')
        ? '개통 당일 첫 충전 <b>' + fmt(priceOf(p)) + '원 이상</b> (기본료만큼) — 부가서비스를 쓴다면 그만큼 더'
        : '첫 달 예상 납부 <b>' + fmt(priceOf(p)) + '원</b> (개통일 기준 일할 계산)';
      q('[data-dg-r-planlink]').setAttribute('href', planUrl(p));
    }

    var primary = q('[data-dg-r-primary]');
    if (r.route === 'online') {
      primary.setAttribute('href', 'https://www.n-telecom.co.kr/saebom');
      primary.setAttribute('target', '_blank');
      primary.setAttribute('rel', 'noopener');
      primary.textContent = '온라인 셀프개통 시작 →';
    } else {
      primary.setAttribute('href', '/visit#reservation');
      primary.removeAttribute('target');
      primary.removeAttribute('rel');
      primary.textContent = '가까운 지점 방문 예약 →';
    }

    var sms = q('[data-dg-r-sms]');
    if (sms) {
      var lines = [
        '7문항 정밀 자가진단 결과를 문의드립니다.',
        '결과: ' + NET_LABEL[r.net] + ' · ' + PAY_LABEL[r.pay] + ' · ' + ROUTE_LABEL[r.route],
        '데이터: ' + CAT_LABEL[r.cat] + ' / 번호: ' + (state.q5 === 'move' ? '번호이동' : '신규'),
        '유심: ' + ({ kt: 'KT 바로유심', lg: '모두의 유심 원칩', esim: 'eSIM(L망)', none: '아직 없음' }[state.q2] || '')
      ];
      if (p) {
        lines.push('추천 요금제: ' + p.name + ' (' + fmt(priceOf(p)) + '원 ' + p.period + ')');
        lines.push('상세: https://saebomtelecom.pages.dev' + planUrl(p));
      }
      lines.push('이름:');
      lines.push('연락처:');
      var raw = 'sms:01077034456?body=' + encodeURIComponent(lines.join('\n'));
      if (window.InflowTag && window.InflowTag.href) { try { raw = window.InflowTag.href(raw); } catch (e) {} }
      sms.setAttribute('href', raw);
    }

    steps.forEach(function (s) { s.hidden = true; });
    resultEl.hidden = false;
    backBtn.hidden = true;
    restartBtn.hidden = false;
    if (tipEl) tipEl.textContent = '결과가 마음에 안 들면 처음부터 다시 골라보세요.';
    if (barEl) barEl.style.width = '100%';
    if (nowEl) nowEl.textContent = String(TOTAL);
    if (progressEl) progressEl.setAttribute('aria-valuenow', String(TOTAL));
    try { resultEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }

  function show(i) {
    idx = Math.max(0, Math.min(TOTAL - 1, i));
    steps.forEach(function (s, n) { s.hidden = (n !== idx); });
    resultEl.hidden = true;
    backBtn.hidden = (idx === 0);
    restartBtn.hidden = true;
    if (tipEl) tipEl.textContent = '답을 고르면 다음 질문으로 넘어가요.';
    if (nowEl) nowEl.textContent = String(idx + 1);
    if (barEl) barEl.style.width = Math.round(((idx + 1) / TOTAL) * 100) + '%';
    if (progressEl) progressEl.setAttribute('aria-valuenow', String(idx + 1));
  }

  root.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var opt = t.closest('.dg-opt');
    if (opt) {
      var qn = opt.getAttribute('data-dg-q');
      var v = opt.getAttribute('data-dg-v');
      state['q' + qn] = v;
      var stepEl = opt.closest('[data-dg-step]');
      Array.prototype.slice.call(stepEl.querySelectorAll('.dg-opt')).forEach(function (b) {
        b.classList.toggle('is-picked', b === opt);
      });
      if (idx >= TOTAL - 1) renderResult();
      else show(idx + 1);
      return;
    }
    if (t.closest('[data-dg-back]')) {
      if (idx > 0) show(idx - 1);
      return;
    }
    if (t.closest('[data-dg-restart]')) {
      state = {};
      Array.prototype.slice.call(root.querySelectorAll('.dg-opt.is-picked')).forEach(function (b) { b.classList.remove('is-picked'); });
      show(0);
      try { root.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e2) {}
    }
  });

  show(0);
})();
