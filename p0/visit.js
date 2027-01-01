/* =========================================================
   새봄통신 P0 — /visit 방문 개통 예약
   · 75개 방문지점 JSON 인라인 → 센터 모달 0ms
   · 26개 요금제 JSON 인라인 → 요금제 모달 즉시
   · 서버 전송 없음 (local only) — 예약증 + 문자(sms:) + PNG
   · 모든 sms: 링크는 inflow-tag.js 가 [새봄통신 · KO · /visit] 를 붙임
   ========================================================= */
(function () {
  'use strict';
  var doc = document;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  var norm = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ''); };

  var CENTERS = [];
  var PLANS = [];
  try { CENTERS = JSON.parse($('#centersData').textContent || '[]'); } catch (e) {}
  try { PLANS = JSON.parse($('#plansData').textContent || '[]'); } catch (e) {}

  var REGION = { seoul: '서울', gyeonggi: '경기', incheon: '인천', gangwon: '강원', chungcheong: '충청', jeolla: '전라·광주', gyeongsang: '경상', jeju: '제주' };
  var NET_LABEL = { kt: 'KT망', lg: 'LG U+망' };
  var PAY_LABEL = { pre: '선불', post: '후불' };

  var form = $('#visitForm');
  var centerModal = $('#centerModal');
  var planModal = $('#planModal');
  var corpModal = $('#corpModal');
  var receiptModal = $('#receiptModal');

  /* ---------- today (KST) ---------- */
  function todayKST() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  }
  var dateInput = $('#visitDate');
  if (dateInput) { dateInput.min = todayKST(); }

  /* ---------- error helpers ---------- */
  function setError(name, msg) {
    var wrap = $('[data-field="' + name + '"]');
    if (!wrap) return;
    var err = $('.err', wrap);
    var controls = $$('.input, .select, .textarea', wrap);
    if (msg) {
      wrap.classList.add('is-invalid');
      controls.forEach(function (c) { c.classList.add('is-invalid'); c.setAttribute('aria-invalid', 'true'); });
      if (err) { err.textContent = msg; err.classList.add('is-shown'); }
    } else {
      wrap.classList.remove('is-invalid');
      controls.forEach(function (c) { c.classList.remove('is-invalid'); c.removeAttribute('aria-invalid'); });
      if (err) { err.textContent = ''; err.classList.remove('is-shown'); }
    }
  }
  function clearErrors() {
    $$('[data-field]', form).forEach(function (w) { setError(w.getAttribute('data-field'), ''); });
    var st = $('#formStatus'); if (st) st.textContent = '';
  }

  /* ---------- CENTER modal ---------- */
  var cSearch = $('#centerSearch'), cRegion = $('#centerRegion'), cList = $('#centerList'), cCount = $('#centerCount');
  var cState = { region: 'all', q: '' };
  function renderCenters() {
    if (!cList) return;
    var q = norm(cState.q);
    var rows = CENTERS.filter(function (c) {
      if (cState.region !== 'all' && c.group !== cState.region) return false;
      if (!q) return true;
      return norm(c.name).indexOf(q) !== -1 || norm(c.area).indexOf(q) !== -1 || norm(REGION[c.group] || '').indexOf(q) !== -1;
    });
    if (cCount) cCount.textContent = REGION[cState.region] === undefined ? '전국' : (cState.region === 'all' ? '전국' : REGION[cState.region]) + ' · ' + rows.length + '곳';
    if (!rows.length) {
      cList.innerHTML = '<p class="pm-empty">검색 결과가 없습니다. 지역을 바꾸거나 지점명 일부(예: 파주, 금촌)로 다시 검색해 보세요.</p>';
      return;
    }
    cList.innerHTML = rows.map(function (c) {
      return '<button class="pm-row" type="button" data-center-slug="' + esc(c.slug) + '" data-center-name="' + esc(c.name) + '" data-center-area="' + esc(c.area) + '">' +
        '<span><strong>' + esc(c.name) + '</strong><small>' + esc(c.area) + ' · ' + esc(REGION[c.group] || '') + '</small></span>' +
        '<span class="pm-pick">선택하기 →</span></button>';
    }).join('');
  }
  if (cRegion) {
    cRegion.innerHTML = '<option value="all">전국 75개 지점</option>' + Object.keys(REGION).map(function (k) {
      return '<option value="' + k + '">' + REGION[k] + '</option>';
    }).join('');
    cRegion.addEventListener('change', function () { cState.region = cRegion.value; renderCenters(); });
  }
  if (cSearch) cSearch.addEventListener('input', function () { cState.q = cSearch.value; renderCenters(); });
  if (cList) {
    cList.addEventListener('click', function (e) {
      var row = e.target.closest ? e.target.closest('[data-center-slug]') : null;
      if (!row) return;
      selectCenterBySlug(row.getAttribute('data-center-slug'), { scroll: false });
      window.P0.closeModal(centerModal);
    });
  }
  $$('[data-open-centers]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      cState.q = ''; cState.region = 'all';
      if (cSearch) cSearch.value = '';
      if (cRegion) cRegion.value = 'all';
      renderCenters();
      window.P0.openModal(centerModal, btn);
    });
  });

  /* ---------- 75개 방문지점 : 페이지에 바로 보이는 카드 목록 (2027-01-01 복원) ----------
     지역 칩(서울·경기·인천·부산…) + 검색 + 지점 카드. 카드를 누르면 아래 예약 요청서에
     방문 지점이 바로 담기고 예약서로 이동한다. 모달 목록과 같은 데이터(CENTERS)를 쓴다. */
  var vcGrid = $('#vcGrid'), vcChips = $('#vcChips'), vcSearch = $('#vcSearch'),
      vcCount = $('#vcCount'), vcEmpty = $('#vcEmpty'), vcChosen = $('#vcChosen');
  var selectedSlug = '';
  var CITY_RULES = [
    ['서울특별시', '서울'], ['경기도', '경기'], ['인천광역시', '인천'], ['부산광역시', '부산'], ['대구광역시', '대구'],
    ['광주광역시', '광주'], ['대전광역시', '대전'], ['울산광역시', '울산'], ['세종특별자치시', '세종'],
    ['강원도', '강원'], ['충청북도', '충북'], ['충청남도', '충남'], ['전라북도', '전북'], ['전라남도', '전남'],
    ['경상북도', '경북'], ['경상남도', '경남'], ['제주특별자치도', '제주']
  ];
  var CITY_ORDER = ['서울', '경기', '인천', '부산', '대구', '광주', '대전', '울산', '세종', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'];
  function cityOf(c) {
    var area = c.area || '';
    for (var i = 0; i < CITY_RULES.length; i++) { if (area.indexOf(CITY_RULES[i][0]) === 0) return CITY_RULES[i][1]; }
    return REGION[c.group] || '기타';
  }
  function applyCenter(name, area, slug) {
    var display = name + ' (' + area + ')';
    if ($('#visitCenterName')) $('#visitCenterName').value = display;
    if ($('#visitCenterValue')) $('#visitCenterValue').value = display;
    if ($('#visitCenterSlug')) $('#visitCenterSlug').value = slug;
    setError('visitCenter', '');
  }
  var vcState = { city: 'all', q: '' };
  var vcCityCount = {};
  CENTERS.forEach(function (c) { var k = cityOf(c); vcCityCount[k] = (vcCityCount[k] || 0) + 1; });
  function renderVcChips() {
    if (!vcChips) return;
    var html = '<button type="button" class="vc-chip" data-vc-city="all" aria-pressed="' + (vcState.city === 'all' ? 'true' : 'false') + '">전체 <b>' + CENTERS.length + '</b></button>';
    CITY_ORDER.forEach(function (city) {
      if (!vcCityCount[city]) return;
      html += '<button type="button" class="vc-chip" data-vc-city="' + esc(city) + '" aria-pressed="' + (vcState.city === city ? 'true' : 'false') + '">' + esc(city) + ' <b>' + vcCityCount[city] + '</b></button>';
    });
    vcChips.innerHTML = html;
  }
  function vcRows() {
    var q = norm(vcState.q);
    return CENTERS.filter(function (c) {
      var city = cityOf(c);
      if (vcState.city !== 'all' && city !== vcState.city) return false;
      if (!q) return true;
      return norm(c.name + ' ' + c.area + ' ' + city + ' ' + (REGION[c.group] || '')).indexOf(q) !== -1;
    });
  }
  function renderVc() {
    if (!vcGrid) return;
    var rows = vcRows();
    if (vcCount) vcCount.textContent = (vcState.city === 'all' ? '전국' : vcState.city) + ' · ' + rows.length + '곳';
    if (vcEmpty) vcEmpty.hidden = rows.length > 0;
    vcGrid.innerHTML = rows.map(function (c) {
      var on = c.slug === selectedSlug;
      return '<button type="button" class="vc-card' + (on ? ' is-selected' : '') + '" data-vc-slug="' + esc(c.slug) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="vc-card-head"><span class="vc-dot" aria-hidden="true"></span><strong>' + esc(c.name) + '</strong></span>' +
        '<span class="vc-card-area">' + esc(c.area) + '</span>' +
        '<span class="vc-card-pick">' + (on ? '선택됨 ✓' : '선택하기 →') + '</span></button>';
    }).join('');
    if (vcChosen) {
      var sel = null;
      for (var i = 0; i < CENTERS.length; i++) { if (CENTERS[i].slug === selectedSlug) sel = CENTERS[i]; }
      if (sel) {
        vcChosen.hidden = false;
        vcChosen.innerHTML = '선택한 지점: <b>' + esc(sel.name) + '</b> (' + esc(sel.area) + ') — 아래 예약 요청서에 담았어요.';
      } else { vcChosen.hidden = true; }
    }
  }
  function selectCenterBySlug(slug, opts) {
    var c = null;
    for (var i = 0; i < CENTERS.length; i++) { if (CENTERS[i].slug === slug) c = CENTERS[i]; }
    if (!c) return;
    selectedSlug = slug;
    applyCenter(c.name, c.area, c.slug);
    renderVc();
    if (opts && opts.scroll) {
      var target = $('#reservation');
      if (target) {
        var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      }
    }
  }
  if (vcChips) {
    vcChips.addEventListener('click', function (e) {
      var chip = e.target.closest ? e.target.closest('[data-vc-city]') : null;
      if (!chip) return;
      vcState.city = chip.getAttribute('data-vc-city');
      renderVcChips();
      renderVc();
    });
  }
  if (vcSearch) vcSearch.addEventListener('input', function () { vcState.q = vcSearch.value; renderVc(); });
  if (vcGrid) {
    vcGrid.addEventListener('click', function (e) {
      var card = e.target.closest ? e.target.closest('[data-vc-slug]') : null;
      if (!card) return;
      selectCenterBySlug(card.getAttribute('data-vc-slug'), { scroll: true });
    });
  }
  renderVcChips();
  renderVc();

  /* ---------- PLAN modal ---------- */
  var pPay = $('#planPay'), pNet = $('#planNet'), pSearch = $('#planSearch'), pList = $('#planList'), pCount = $('#planCount');
  var pState = { pay: 'all', net: 'all', q: '' };
  function planPrice(p) { return p.price + '원' + (p.type === 'pre' ? ' / 30일' : ' / 월'); }
  function renderPlans() {
    if (!pList) return;
    var q = norm(pState.q);
    var rows = PLANS.filter(function (p) {
      if (pState.pay !== 'all' && p.type !== pState.pay) return false;
      if (pState.net !== 'all' && p.net !== pState.net) return false;
      if (!q) return true;
      var hay = norm(p.name + ' ' + p.forx + ' ' + (p.badge || '') + ' ' + p.specs.map(function (s) { return s[1]; }).join(' '));
      return hay.indexOf(q) !== -1;
    });
    if (pCount) pCount.textContent = '선택 가능한 요금제 ' + rows.length + '개입니다.';
    if (!rows.length) {
      pList.innerHTML = '<p class="pm-empty">검색 결과가 없습니다. 다른 검색어(예: 10GB, 밀리, 쿠팡)로 찾아보세요.</p>';
      return;
    }
    pList.innerHTML = rows.map(function (p, i) {
      var tag = p.net === 'kt' ? 'chip-kt' : 'chip-lg';
      return '<button class="pm-row pm-row--plan" type="button" data-plan-idx="' + PLANS.indexOf(p) + '">' +
        '<span class="pm-plan-main"><span class="pm-tags"><span class="chip ' + tag + '">' + NET_LABEL[p.net] + ' · ' + PAY_LABEL[p.type] + '</span>' +
        (p.badge ? '<span class="chip chip-neutral">' + esc(p.badge) + '</span>' : '') + '</span>' +
        '<strong>' + esc(p.name) + '</strong>' +
        '<small>통화 ' + esc(p.specs[1][1]) + ' · 문자 ' + esc(p.specs[2][1]) + ' · 데이터 ' + esc(p.specs[0][1]) + '</small></span>' +
        '<span class="pm-price">' + esc(planPrice(p)) + '<br><span class="pm-pick">선택하기 →</span></span></button>';
    }).join('');
  }
  if (pPay) pPay.addEventListener('change', function () { pState.pay = pPay.value; renderPlans(); });
  if (pNet) pNet.addEventListener('change', function () { pState.net = pNet.value; renderPlans(); });
  if (pSearch) pSearch.addEventListener('input', function () { pState.q = pSearch.value; renderPlans(); });
  function choosePlan(name, net, type) {
    if ($('#planName')) $('#planName').value = name;
    if ($('#planValue')) $('#planValue').value = name;
    if (net) {
      var radio = form.querySelector('input[name="network"][value="' + net.toUpperCase() + '"]');
      if (radio) radio.checked = true;
    }
    setError('planName', '');
  }
  if (pList) {
    pList.addEventListener('click', function (e) {
      var row = e.target.closest ? e.target.closest('[data-plan-idx]') : null;
      if (!row) return;
      var p = PLANS[parseInt(row.getAttribute('data-plan-idx'), 10)];
      if (!p) return;
      choosePlan(p.name, p.net, p.type);
      window.P0.closeModal(planModal);
    });
  }
  var consultBtn = $('#planConsult');
  if (consultBtn) {
    consultBtn.addEventListener('click', function () {
      choosePlan('상담 후 결정', null, null);
      window.P0.closeModal(planModal);
    });
  }
  $$('[data-open-plans]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      pState.q = ''; pState.pay = 'all'; pState.net = 'all';
      if (pSearch) pSearch.value = '';
      if (pPay) pPay.value = 'all';
      if (pNet) pNet.value = 'all';
      renderPlans();
      window.P0.openModal(planModal, btn);
    });
  });

  /* ---------- corporate docs modal ---------- */
  $$('[data-open-corp]').forEach(function (btn) {
    btn.addEventListener('click', function () { window.P0.openModal(corpModal, btn); });
  });

  /* ---------- activation type → port fields ---------- */
  var portFields = $('#portFields');
  var portCarrier = $('#portCarrierField');
  function syncPort() {
    var t = form.querySelector('input[name="activationType"]:checked');
    var isPort = !!t && t.value === 'port';
    if (portFields) portFields.hidden = !isPort;
    if (portCarrier) portCarrier.hidden = !isPort;
  }
  $$('input[name="activationType"]', form).forEach(function (r) { r.addEventListener('change', syncPort); });
  syncPort();

  /* ---------- notes counter ---------- */
  var notes = $('#notes'), notesCount = $('#notesCount');
  if (notes) {
    var updCount = function () { if (notesCount) notesCount.textContent = notes.value.length + ' / 250'; };
    notes.addEventListener('input', updCount); updCount();
  }

  /* ---------- validation + receipt ---------- */
  function digits(s) { return String(s || '').replace(/[^0-9]/g, ''); }
  function fmtPhone(raw) {
    var d = digits(raw);
    if (d.length === 11) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
    if (d.length === 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    return String(raw || '').trim();
  }
  function dateKR(v) {
    if (!v) return '';
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    return m ? m[1] + '.' + m[2] + '.' + m[3] : v;
  }
  function makeReceiptNo() {
    var d = todayKST().replace(/-/g, '');
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var tail = '';
    for (var i = 0; i < 4; i++) tail += chars.charAt(Math.floor(Math.random() * chars.length));
    return 'SB-' + d + '-' + tail;
  }

  function validate() {
    clearErrors();
    var errors = [];
    var v = {
      name: ($('#subscriberName') || {}).value || '',
      birth: ($('#birthDate') || {}).value || '',
      phone: ($('#contactPhone') || {}).value || '',
      customerType: ($('#customerType') || {}).value || '',
      center: ($('#visitCenterValue') || {}).value || '',
      plan: ($('#planValue') || {}).value || '',
      date: ($('#visitDate') || {}).value || '',
      time: ($('#visitTime') || {}).value || '',
      consent: ($('#privacyConsent') || {}).checked || false,
      pay: (form.querySelector('input[name="paymentType"]:checked') || {}).value || 'pre',
      act: (form.querySelector('input[name="activationType"]:checked') || {}).value || 'new',
      net: (form.querySelector('input[name="network"]:checked') || {}).value || 'KT',
      curPhone: ($('#currentPhone') || {}).value || '',
      curCarrier: ($('#currentCarrier') || {}).value || '',
      notes: ($('#notes') || {}).value || ''
    };
    if (v.name.trim().length < 2) { setError('name', '명의자 성명을 2자 이상 입력해 주세요.'); errors.push('subscriberName'); }
    if (v.birth.trim() && digits(v.birth).length !== 8) { setError('birthDate', '생년월일은 8자리 숫자로 입력해 주세요. (예: 19800707)'); errors.push('birthDate'); }
    if (!/^01[016789]-?\d{3,4}-?\d{4}$/.test(v.phone.replace(/\s/g, ''))) { setError('phone', '연락 가능한 휴대폰 번호를 정확히 입력해 주세요. (예: 010-1234-5678)'); errors.push('contactPhone'); }
    if (!v.customerType) { setError('customerType', '고객 유형을 선택해 주세요.'); errors.push('customerType'); }
    if (!v.center) { setError('visitCenter', '방문 희망 지점을 선택해 주세요.'); errors.push('visitCenter'); }
    if (!v.plan) { setError('planName', "가입 희망 요금제를 선택하거나 '상담 후 결정'을 선택해 주세요."); errors.push('planName'); }
    if (v.act === 'port' && v.curPhone.trim() && !/^01[016789]-?\d{3,4}-?\d{4}$/.test(v.curPhone.replace(/\s/g, ''))) {
      setError('currentPhone', '현재 사용 중인 번호를 정확히 입력해 주세요.'); errors.push('currentPhone');
    }
    if (!v.date) { setError('visitDate', '방문 희망 날짜를 선택해 주세요.'); errors.push('visitDate'); }
    else if (v.date < todayKST()) { setError('visitDate', '오늘 이후의 날짜를 선택해 주세요.'); errors.push('visitDate'); }
    if (!v.time) { setError('visitTime', '방문 희망 시간을 선택해 주세요.'); errors.push('visitTime'); }
    if (!v.consent) { setError('consent', '예약 처리를 위한 개인정보 수집·이용에 동의해 주세요.'); errors.push('privacyConsent'); }
    return { ok: errors.length === 0, errors: errors, v: v };
  }

  var lastReceipt = null;
  function buildSmsText(r) {
    var lines = [
      '[방문개통 예약 요청]',
      '접수번호: ' + r.no,
      '성명: ' + r.name,
      '연락처: ' + r.phone,
      '개통 유형: ' + r.payLabel + ' · ' + r.actLabel,
      '통신망: ' + r.netLabel,
      '희망 요금제: ' + r.plan,
      '방문 희망 지점: ' + r.center,
      '방문 희망 일정: ' + r.dateKR + ' ' + r.time,
      r.carrier || r.curPhone ? '현재 통신사·번호: ' + [r.carrier, r.curPhone].filter(Boolean).join(' ') : '',
      r.notes ? '요청사항: ' + r.notes : '',
      '※ 예약 요청이며 담당자 확인 후 확정됩니다.'
    ].filter(Boolean);
    var raw = lines.join('\n');
    return window.InflowTag ? window.InflowTag.apply(raw) : raw;
  }

  function fillReceipt(r) {
    var set = function (sel, val) { $$(sel).forEach(function (el) { el.textContent = val; }); };
    set('[data-rec="no"]', r.no);
    set('[data-rec="name"]', r.name);
    set('[data-rec="phone"]', r.phone);
    set('[data-rec="type"]', r.payLabel + ' · ' + r.actLabel);
    set('[data-rec="net"]', r.netLabel);
    set('[data-rec="plan"]', r.plan);
    set('[data-rec="center"]', r.center);
    set('[data-rec="date"]', r.dateKR + ' ' + r.time);
    set('[data-rec="notes"]', r.notes || '없음');
    var sms = $('#receiptSms');
    if (sms) {
      sms.setAttribute('href', 'sms:01077034456?body=' + encodeURIComponent(r.smsText));
      if (window.InflowTag) window.InflowTag.decorate(sms);
    }
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      /* honeypot */
      var hp = $('#website');
      if (hp && hp.value) return;
      var res = validate();
      var status = $('#formStatus');
      if (!res.ok) {
        if (status) status.textContent = '입력하지 않았거나 형식이 맞지 않는 항목이 ' + res.errors.length + '개 있습니다. 확인해 주세요.';
        var first = res.errors[0];
        var el = $('#' + first) || form.querySelector('[name="' + first + '"]');
        if (el && el.focus) { try { el.focus(); } catch (err) {} }
        return;
      }
      var v = res.v;
      var r = {
        no: makeReceiptNo(),
        name: v.name.trim(),
        phone: fmtPhone(v.phone),
        payLabel: v.pay === 'post' ? '후불' : '선불',
        actLabel: v.act === 'port' ? '번호이동' : '신규개통',
        netLabel: v.net === 'LG' ? 'LG U+망' : 'KT망',
        plan: v.plan,
        center: v.center,
        dateKR: dateKR(v.date),
        time: v.time,
        notes: v.notes.trim(),
        carrier: v.act === 'port' ? v.curCarrier : '',
        curPhone: v.act === 'port' ? v.curPhone : ''
      };
      r.smsText = buildSmsText(r);
      lastReceipt = r;
      fillReceipt(r);
      if (status) status.textContent = '예약증이 만들어졌습니다. 문자로 접수 내용을 보내 주세요.';
      window.P0.openModal(receiptModal, $('#submitBtn'));
    });
  }

  /* ---------- copy sms text ---------- */
  var copyBtn = $('#receiptCopy');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      if (!lastReceipt) return;
      var text = lastReceipt.smsText;
      var done = function () { window.P0.showToast('예약 내용을 복사했어요. 카톡에 붙여넣어 주세요.'); };
      var fail = function () { window.P0.showToast('복사에 실패했어요. 문자 버튼을 이용해 주세요.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(fail);
      } else {
        try {
          var ta = doc.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px';
          doc.body.appendChild(ta); ta.select(); doc.execCommand('copy'); doc.body.removeChild(ta); done();
        } catch (err) { fail(); }
      }
    });
  }

  /* ---------- receipt PNG (local canvas only) ---------- */
  var pngBtn = $('#receiptPng');
  if (pngBtn) {
    pngBtn.addEventListener('click', function () {
      if (!lastReceipt) return;
      var r = lastReceipt;
      var W = 1080;
      var rows = [
        ['접수번호', r.no],
        ['성명', r.name],
        ['연락처', r.phone],
        ['개통 유형', r.payLabel + ' · ' + r.actLabel],
        ['통신망', r.netLabel],
        ['희망 요금제', r.plan],
        ['방문 희망 지점', r.center],
        ['방문 희망 일정', r.dateKR + ' ' + r.time],
        ['요청사항', r.notes || '없음']
      ];
      var H = 300 + rows.length * 84 + 190;
      var cv = doc.createElement('canvas'); cv.width = W; cv.height = H;
      var ctx = cv.getContext('2d');
      var F = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#064E3B'; ctx.fillRect(0, 0, W, 190);
      ctx.fillStyle = '#A7E7C8'; ctx.font = '700 28px ' + F; ctx.fillText('새봄통신 · 방문개통 예약 요청서', 60, 76);
      ctx.fillStyle = '#ffffff'; ctx.font = '800 52px ' + F; ctx.fillText('예약 접수증', 60, 146);
      ctx.fillStyle = '#EAF7F0'; ctx.font = '600 26px ' + F; ctx.textAlign = 'right'; ctx.fillText(r.no, W - 60, 146); ctx.textAlign = 'left';
      var y = 268;
      rows.forEach(function (row) {
        ctx.fillStyle = '#5E6E66'; ctx.font = '700 25px ' + F; ctx.fillText(row[0], 60, y);
        ctx.fillStyle = '#10201A'; ctx.font = '700 30px ' + F;
        var val = row[1];
        if (row[0] === '방문 희망 지점' && val.length > 26) val = val.slice(0, 26) + '…';
        ctx.fillText(val, 320, y);
        ctx.strokeStyle = '#DCE8E2'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(60, y + 30); ctx.lineTo(W - 60, y + 30); ctx.stroke();
        y += 84;
      });
      ctx.fillStyle = '#8A5200'; ctx.font = '700 25px ' + F;
      ctx.fillText('※ 예약 요청만으로 확정되지 않습니다. 담당자 확인 후 예약 확정 안내를 드립니다.', 60, y + 26);
      ctx.fillStyle = '#5E6E66'; ctx.font = '600 23px ' + F;
      ctx.fillText('문의: 카카오톡 채널 pf.kakao.com/_DBGeX/chat · 문자 010-7703-4456 (매일 09:00~23:59)', 60, y + 70);
      try {
        cv.toBlob(function (blob) {
          if (!blob) { window.P0.showToast('이미지를 만들지 못했어요.'); return; }
          var url = URL.createObjectURL(blob);
          var a = doc.createElement('a'); a.href = url; a.download = 'saebom-reservation-' + r.no + '.png';
          doc.body.appendChild(a); a.click(); doc.body.removeChild(a);
          setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
          window.P0.showToast('예약증 이미지를 저장했어요.');
        }, 'image/png');
      } catch (err) { window.P0.showToast('이미지 저장을 지원하지 않는 브라우저예요.'); }
    });
  }

  /* ---------- prefill from ?plan= ---------- */
  (function () {
    var planParam = '';
    try { planParam = new URLSearchParams(location.search).get('plan') || ''; } catch (e) {}
    if (planParam) {
      var name = planParam.trim();
      var match = PLANS.filter(function (p) { return p.name === name; })[0];
      if (match) choosePlan(match.name, match.net, match.type);
      else choosePlan(name, /^LG/.test(name) ? 'lg' : 'kt', null);
    }
  })();

  /* initial renders (so first modal open is instant even before filters) */
  renderCenters();
  renderPlans();
})();
