/* =========================================================
   새봄통신 P0 — /esim compatibility checker
   · 선택값은 저장·전송하지 않음 (local only, no network)
   · 3문항 × 3선택 = 27조합 → 초록(가능) / 노랑(주의·유심 권장)
   ========================================================= */
(function () {
  'use strict';
  var doc = document;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };

  var KAKAO = 'https://pf.kakao.com/_DBGeX/chat';
  var SELF = 'https://www.n-telecom.co.kr/saebom';
  var checker = $('#esimChecker');
  if (!checker) return;
  var result = $('#checkerResult');
  var state = { q1: '', q2: '', q3: '' };

  var VIEWS = {
    idle: {
      cls: 'is-idle', ico: '?', title: '세 항목을 선택해 주세요',
      text: '선택 결과에 따라 개통 시작, 기기 확인, 유심 준비 또는 상담 경로를 안내합니다.',
      actions: []
    },
    ok: {
      cls: 'is-ok', ico: '✓', title: 'L망(LG U+) eSIM 신청을 준비할 수 있습니다',
      text: 'EID·eSIM 메뉴와 간편인증 준비가 확인되었습니다. 온라인 개통 화면에서 [유심보유 → 유심유형: ESIM]을 선택하고 모델번호·일련번호(OMD)를 입력해 진행해 주세요. 발급비 2,750원이 있습니다.',
      actions: [
        { href: SELF, label: 'L망 eSIM 개통 시작 ↗', cls: 'btn-primary', ext: true },
        { href: '#support', label: 'EID·모델 확인 방법', cls: 'btn-outline' },
        { href: '/plans', label: 'L망 요금제 보기', cls: 'btn-outline' }
      ]
    },
    none: {
      cls: 'is-warn', ico: '!', title: '현재 휴대폰은 실물 유심 경로가 안전합니다',
      text: 'EID와 eSIM 추가 메뉴가 모두 없다면 eSIM을 바로 신청하지 말고 실물 유심을 준비해 주세요. KT망은 KT 바로유심, LG U+망은 모두의 유심 원칩이 필요합니다.',
      actions: [
        { href: '/usim', label: '유심 구매 방법 보기 →', cls: 'btn-primary' },
        { href: '/visit#reservation', label: '방문 개통 예약', cls: 'btn-outline' }
      ]
    },
    unchecked: {
      cls: 'is-warn', ico: '!', title: '먼저 휴대폰에서 EID를 확인해 주세요',
      text: '전화 키패드에 *#06#을 입력해 EID·IMEI1·IMEI2가 표시되는지 확인하세요. 설정에서 eSIM 추가 메뉴도 함께 확인하면 정확합니다.',
      actions: [
        { href: '#support', label: 'EID 확인 방법 보기', cls: 'btn-primary' },
        { href: '/usim', label: '실물 유심 준비 방법', cls: 'btn-outline' }
      ]
    },
    authHard: {
      cls: 'is-warn', ico: '!', title: '간편인증이 어려우면 상담·방문으로 진행하세요',
      text: 'eSIM도 본인인증(안면인증·간편인증)이 필요합니다. 인증 수단이 없거나 계속 막히면 카카오톡·문자로 기종과 상황을 알려 주시면 가능한 방법부터 안내해 드립니다.',
      actions: [
        { href: KAKAO, label: '카카오톡 상담', cls: 'btn-kakao', ext: true },
        { href: '/visit#reservation', label: '방문 개통 예약하기 →', cls: 'btn-outline' }
      ]
    },
    authUnsure: {
      cls: 'is-warn', ico: '!', title: '간편인증 수단을 먼저 확인해 주세요',
      text: '본인 명의 휴대폰의 간편인증(카카오·네이버·PASS 등)과 안면인증이 가능한지 먼저 확인하세요. 확인 방법은 안면인증 가이드에 순서대로 정리해 두었습니다.',
      actions: [
        { href: '/guide/face-auth', label: '간편인증 확인 방법 →', cls: 'btn-primary' },
        { href: KAKAO, label: '카카오톡 상담', cls: 'btn-kakao', ext: true }
      ]
    }
  };

  function decide() {
    if (!state.q1 || !state.q2 || !state.q3) return 'idle';
    if (state.q2 === 'none') return 'none';
    if (state.q2 === 'unchecked') return 'unchecked';
    if (state.q3 === 'hard') return 'authHard';
    if (state.q3 === 'unsure') return 'authUnsure';
    if (state.q2 === 'has' && state.q3 === 'can') return 'ok';
    return 'unchecked';
  }

  function render() {
    var key = decide();
    var v = VIEWS[key] || VIEWS.idle;
    result.className = 'checker-result ' + v.cls;
    result.setAttribute('data-verdict', key);
    var actions = v.actions.map(function (a) {
      var attrs = a.ext ? ' target="_blank" rel="noopener"' : '';
      return '<a class="btn ' + a.cls + '" href="' + a.href + '"' + attrs + '>' + a.label + '</a>';
    }).join('');
    result.innerHTML =
      '<div class="cr-head"><span class="cr-ico" aria-hidden="true">' + v.ico + '</span>' +
      '<div><h3 class="cr-title">' + v.title + '</h3><p class="cr-text">' + v.text + '</p></div></div>' +
      (actions ? '<div class="cr-actions">' + actions + '</div>' : '');
    if (window.InflowTag) window.InflowTag.decorate(result);
  }

  $$('.checker-opt', checker).forEach(function (btn) {
    btn.addEventListener('click', function () {
      var q = btn.getAttribute('data-q');
      state[q] = btn.getAttribute('data-v');
      $$('.checker-opt[data-q="' + q + '"]', checker).forEach(function (b) {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      render();
    });
  });
  render();
})();
