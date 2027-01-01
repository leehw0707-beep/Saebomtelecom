/* =========================================================
   새봄통신 — interactions
   ========================================================= */
/* 2027-01-01 유입 꼬리표 — /inflow-tag.js (window.InflowTag) 가 문자·예약 본문 첫 줄에
   [새봄통신 · 언어 · 페이지] 를 붙인다. 스크립트가 없으면 원문 그대로 통과. */
function inflowTag(text) { return window.InflowTag ? window.InflowTag.apply(text) : text; }
(function () {
  'use strict';

  var KAKAO = 'https://pf.kakao.com/_DBGeX/chat';
  var OPEN = 'https://www.n-telecom.co.kr/saebom';
  var MSAFER = 'https://www.msafer.or.kr';

  /* ---------- header & mobile bar state ---------- */
  var header = document.getElementById('siteHeader');
  var mobileBar = document.getElementById('mobileBar');

  function onScroll() {
    var y = window.scrollY || window.pageYOffset || 0;
    if (header) header.classList.toggle('is-scrolled', y > 8);
    if (mobileBar) mobileBar.classList.toggle('is-visible', y > 300);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- reveal on scroll ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    Array.prototype.forEach.call(revealEls, function (el) { io.observe(el); });
  } else {
    Array.prototype.forEach.call(revealEls, function (el) { el.classList.add('in'); });
  }

  /* ---------- tabs (usim + plans) ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[role="tablist"]'), function (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));

    function activate(tab) {
      tabs.forEach(function (t) {
        var selected = t === tab;
        t.classList.toggle('is-active', selected);
        t.setAttribute('aria-selected', selected ? 'true' : 'false');
        t.setAttribute('tabindex', selected ? '0' : '-1');

        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) {
          panel.hidden = !selected;
          panel.classList.toggle('is-active', selected);
        }
      });
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { activate(tab); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
        if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === 'Home') next = tabs[0];
        if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) {
          e.preventDefault();
          next.focus();
          activate(next);
        }
      });
    });
  });

  /* ---------- 30-second pre-check ---------- */
  var form = document.getElementById('checkForm');
  if (form) {
    var inputs = Array.prototype.slice.call(form.querySelectorAll('input[data-check]'));
    var ring = document.getElementById('ring');
    var ringNum = document.getElementById('ringNum');
    var label = document.getElementById('resultLabel');
    var title = document.getElementById('resultTitle');
    var desc = document.getElementById('resultDesc');
    var list = document.getElementById('resultList');
    var cta = document.getElementById('resultCta');
    var card = document.getElementById('resultCard');

    var ITEMS = {
      id: {
        label: '신분증 원본',
        hint: '실물 주민등록증이나 운전면허증이 필요합니다. 사본·화면 캡처는 인정되지 않습니다.'
      },
      auth: {
        label: '본인 명의 간편인증서',
        hint: '카카오·토스·PASS·KB국민·신한 중 1개와 안면인증용 카메라가 필요합니다.'
      },
      usim: {
        label: '통신망에 맞는 유심',
        hint: 'KT망은 KT 바로유심, LG망은 모두의 원칩(각 8,800원)을 준비하세요.'
      },
      msafer: {
        label: '엠세이퍼 가입제한 해제',
        hint: '가입제한이 있으면 본인이 09:00~22:00에 먼저 해제해야 합니다.'
      }
    };

    var ALMOST = {
      id: '실물 신분증만 준비되면 바로 접수할 수 있습니다. 사본이나 사진은 인정되지 않습니다.',
      auth: '본인 명의 간편인증서 1개만 있으면 됩니다. 없다면 발급 방법부터 안내해 드립니다.',
      usim: '유심만 구매하면 접수 준비가 끝납니다. KT망은 바로유심, LG망은 모두의 원칩입니다.',
      msafer: '엠세이퍼 가입제한만 해제하면 됩니다. 본인만 해제할 수 있고 09:00~22:00에 가능합니다.'
    };

    function checkedKeys() {
      return inputs.filter(function (i) { return i.checked; })
        .map(function (i) { return i.getAttribute('data-check'); });
    }

    function missingKeys() {
      return inputs.filter(function (i) { return !i.checked; })
        .map(function (i) { return i.getAttribute('data-check'); });
    }

    function setCta(text, href, blank) {
      cta.textContent = text;
      cta.setAttribute('href', href);
      if (blank) {
        cta.setAttribute('target', '_blank');
        cta.setAttribute('rel', 'noopener');
      } else {
        cta.removeAttribute('target');
        cta.removeAttribute('rel');
      }
    }

    function render() {
      var done = checkedKeys();
      var missing = missingKeys();
      var n = done.length;
      var pct = Math.round((n / 4) * 100);

      ring.style.setProperty('--p', pct);
      ringNum.textContent = String(n);
      card.classList.toggle('is-ready', n === 4);

      if (n === 4) {
        label.textContent = '개통 가능';
        title.textContent = '지금 바로 셀프개통할 수 있습니다';
        desc.textContent = '네 가지가 모두 준비됐습니다. 개통 페이지에서 망(KT/LG)과 신규·번호이동만 맞춰 접수하세요.';
        list.innerHTML =
          '<li>유심은 <b>개통 완료를 확인한 뒤</b>에 장착하고 2~3번 재부팅하세요.</li>' +
          '<li><b>당일 안에 첫 충전</b>을 마쳐야 회선이 정지되지 않습니다.</li>';
        setCta('비대면 개통 페이지로 이동', OPEN, true);
        return;
      }

      label.textContent = n === 0 ? '준비 시작' : '준비 중';

      if (n === 0) {
        title.textContent = '준비물부터 하나씩 확인해 보세요';
        desc.textContent = '준비된 항목만 눌러 주세요. 네 가지가 모두 채워지면 개통 페이지에서 바로 접수할 수 있습니다.';
      } else if (n === 3) {
        title.textContent = '한 가지만 더 준비하면 됩니다';
        desc.textContent = ALMOST[missing[0]] || '한 가지만 더 준비하면 바로 접수할 수 있습니다.';
      } else if (n === 2) {
        title.textContent = '절반을 준비하셨습니다';
        desc.textContent = '남은 항목을 채우면 셀프개통까지 5분이면 충분합니다. 순서가 헷갈리면 카카오톡으로 상황만 알려 주세요.';
      } else {
        title.textContent = '한 가지는 준비되었습니다';
        desc.textContent = '나머지 준비물을 하나씩 채워 보세요. 무엇부터 해야 할지 모르겠다면 카카오톡이 가장 빠릅니다.';
      }

      list.innerHTML = missing.slice(0, 2).map(function (key) {
        return '<li><span><b>' + ITEMS[key].label + '</b> — ' + ITEMS[key].hint + '</span></li>';
      }).join('');

      if (n === 3 && missing[0] === 'usim') {
        setCta('유심 구매처와 번호 입력 팁 보기', '#usim', false);
      } else if (n === 3 && missing[0] === 'msafer') {
        setCta('엠세이퍼에서 가입제한 확인하기', MSAFER, true);
      } else {
        setCta('카톡으로 상황 먼저 확인하기', KAKAO, true);
      }
    }

    inputs.forEach(function (input) {
      input.addEventListener('change', render);
    });
    render();
  }

  /* ---------- FAQ accordion ---------- */
  var accordion = document.getElementById('accordion');
  if (accordion) {
    var buttons = Array.prototype.slice.call(accordion.querySelectorAll('.acc-btn'));

    function close(btn) {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      btn.setAttribute('aria-expanded', 'false');
      btn.parentElement.classList.remove('is-open');
      if (panel) panel.hidden = true;
    }

    function open(btn) {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      btn.setAttribute('aria-expanded', 'true');
      btn.parentElement.classList.add('is-open');
      if (panel) panel.hidden = false;
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var isOpen = btn.getAttribute('aria-expanded') === 'true';
        buttons.forEach(close);
        if (!isOpen) open(btn);
      });
    });
  }

  /* ---------- 10초 개통 자가진단기 ---------- */
  var SMS_DEFAULT = 'sms:01077034456?body=' + encodeURIComponent(
    inflowTag('[새봄통신 개통예약]\n이름:\n지역:\n방식(셀프/방문):\n통신망(KT/LG):')
  );

  var KAKAO_BTN = { label: '💬 카톡 상담', href: KAKAO, blank: true, style: 'outline' };
  var SMS_BTN = { label: '📱 문자 10초 예약', href: SMS_DEFAULT, blank: false, style: 'outline' };
  var OPEN_BTN = { label: '⚡ 셀프개통 바로가기', href: OPEN, blank: true, style: 'primary' };
  var MSAFER_BTN = { label: '🔎 엠세이퍼에서 확인하기', href: MSAFER, blank: true, style: 'primary' };

  function judge(a, smsHref) {
    var cert = a.cert === 'yes';
    var keep = a.keep === 'keep';

    if (a.limit === 'msafer') {
      return {
        verdict: '해제 먼저', cls: 'v-cond',
        title: '엠세이퍼 가입제한을 먼저 풀어야 합니다',
        desc: '가입제한이 걸린 상태에서는 셀프개통 화면에서 본인확인 단계가 막힙니다. 해제는 본인만 할 수 있고 09:00~22:00에 가능합니다.',
        why: [
          '해제 경로는 엠세이퍼(msafer.or.kr) · PASS 앱 · 카카오뱅크 앱 세 곳입니다.',
          '해제 후 다시 접수하면 됩니다. 반영까지 시간이 걸릴 수 있습니다.',
          keep
            ? '번호를 유지하려면 가입제한과 함께 <b>미납 여부</b>도 확인해야 합니다.'
            : '새 번호 신규개통은 해제 후 바로 접수할 수 있습니다.'
        ],
        actions: [MSAFER_BTN, SMS_BTN, KAKAO_BTN]
      };
    }

    if (a.limit === 'unpaid' && keep) {
      return {
        verdict: '조건부 가능', cls: 'v-cond',
        title: '번호 유지(번호이동)는 미납 완납이 먼저입니다',
        desc: '미납이 남은 번호는 그대로는 번호이동이 되지 않습니다. 기존 회선을 먼저 해지하면 되돌릴 수 없는 경우가 있으니 해지는 가장 마지막에 하세요.',
        why: [
          '미납 완납 → 이동 가능 여부 확인 → 접수 순서로 진행합니다.',
          '번호이동 접수는 <b>월~토 10:00~19:50</b>이고, 일요일·명절 당일은 접수되지 않습니다.',
          '완납이 어렵다면 새 번호 선불개통으로 방향을 바꿀 수 있습니다.'
        ],
        actions: [
          { label: '📱 문자로 미납·번호 상태 보내기', href: smsHref || SMS_DEFAULT, blank: false, style: 'primary' },
          KAKAO_BTN
        ]
      };
    }

    if (a.limit === 'unpaid') {
      if (!cert) return needCert();
      return {
        verdict: '셀프개통 가능', cls: 'v-go',
        title: '오늘 새 번호로 선불 개통할 수 있습니다',
        desc: '선불폰은 요금을 먼저 충전하는 방식이라 후불 심사와 확인 기준이 다릅니다. 타사 통신비 미납·정지 상태에서도 본인 명의 새 번호 신규개통이 되는 경우가 많습니다.',
        why: [
          '앤텔레콤 자사 미납, 명의도용 가입제한, 최근 180일 내 3회선 초과는 제한될 수 있습니다.',
          '신규 접수는 <b>매일 08:00~21:50</b>입니다.',
          '유심(8,800원)은 <b>개통 완료를 확인한 뒤</b> 장착하고, 당일 안에 첫 충전을 마치세요.'
        ],
        actions: [OPEN_BTN, SMS_BTN]
      };
    }

    if (a.limit === 'unknown') {
      return {
        verdict: '확인 필요', cls: 'v-check',
        title: '세 가지만 확인하면 판정이 끝납니다',
        desc: '미납과 가입제한은 앱에서 바로 확인할 수 있습니다. 확인한 결과를 문자로 보내주시면 가능한 방법을 정리해 회신드립니다.',
        why: [
          '미납: 쓰던 통신사 앱의 요금 조회에서 확인합니다.',
          '가입제한: 엠세이퍼(msafer.or.kr)에서 <b>09:00~22:00</b>에 확인·해제합니다.',
          '간편인증서: 카카오·토스·PASS·KB국민·신한 앱에서 3~5분이면 발급됩니다.'
        ],
        actions: [SMS_BTN, KAKAO_BTN, MSAFER_BTN]
      };
    }

    if (!cert) return needCert();

    if (keep) {
      return {
        verdict: '셀프개통 가능', cls: 'v-go',
        title: '번호는 그대로, 요금만 낮추는 번호이동이 가능합니다',
        desc: '기존 회선을 먼저 해지하지 마세요. 번호이동 접수는 월~토 10:00~19:50이고, 일요일·명절 당일은 접수되지 않습니다.',
        why: [
          '접수 전까지 기존 회선은 <b>그대로 두는 것</b>이 안전합니다.',
          '번호이동 사전동의 문자를 받았다면 내용과 유효기간을 확인하세요.',
          '개통 완료를 확인한 뒤 기존 회선을 정리합니다.'
        ],
        actions: [OPEN_BTN, SMS_BTN]
      };
    }

    return {
      verdict: '셀프개통 가능', cls: 'v-go',
      title: '지금 바로 10분 안에 셀프개통할 수 있습니다',
      desc: '본인 명의 간편인증서가 있고 가입제한이 없다면, 유심만 준비됐을 때 비대면 셀프개통으로 끝납니다.',
      why: [
        '유심: KT망은 <b>KT 바로유심</b>, LG망은 <b>모두의 원칩</b> (각 8,800원)',
        '신규 접수는 <b>매일 08:00~21:50</b>입니다.',
        '개통 완료 확인 → 유심 장착 → 재부팅 2~3회 → 당일 첫 충전 순서로 진행하세요.'
      ],
      actions: [OPEN_BTN, SMS_BTN]
    };
  }

  function needCert() {
    return {
      verdict: '조건부 가능', cls: 'v-cond',
      title: '간편인증서 1개만 있으면 셀프개통됩니다',
      desc: '비대면 개통은 본인 명의 간편인증서와 안면인증으로 본인확인을 합니다. 카카오·토스·PASS·KB국민·신한 중 1개를 3~5분이면 발급할 수 있습니다.',
      why: [
        '발급: 카카오톡 인증서 · 토스 · PASS · KB국민 · 신한 앱',
        '발급 후 셀프개통 화면에서 5분이면 접수됩니다.',
        '인증이 계속 막히면 <b>오류 문구를 그대로</b> 문자로 보내주세요. 화면마다 원인이 다릅니다.'
      ],
      actions: [
        { label: '💬 카톡으로 발급 안내 받기', href: KAKAO, blank: true, style: 'primary' },
        SMS_BTN
      ]
    };
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-diag]'), function (diag) {
    var steps = Array.prototype.slice.call(diag.querySelectorAll('.diag-step'));
    var result = diag.querySelector('.diag-result');
    var bars = Array.prototype.slice.call(diag.querySelectorAll('.diag-bars i'));
    var counter = diag.querySelector('.diag-count');
    var smsHref = diag.getAttribute('data-sms') || SMS_DEFAULT;
    var answers = {};
    var idx = 0;

    function paintBars() {
      bars.forEach(function (bar, i) {
        bar.classList.toggle('on', i <= idx);
      });
      if (counter) counter.textContent = idx < steps.length ? (idx + 1) + ' / ' + steps.length : '결과';
    }

    function showStep(n) {
      idx = n;
      steps.forEach(function (step, i) { step.hidden = i !== n; });
      result.hidden = true;
      paintBars();
    }

    function smsFor(btn) {
      if (btn.href !== SMS_DEFAULT) return btn;
      var copy = {};
      for (var k in btn) if (Object.prototype.hasOwnProperty.call(btn, k)) copy[k] = btn[k];
      copy.href = smsHref;
      return copy;
    }

    function showResult() {
      var out = judge({ cert: answers.cert, limit: answers.limit, keep: answers.keep }, smsHref);
      steps.forEach(function (step) { step.hidden = true; });
      result.hidden = false;

      var badge = document.createElement('span');
      badge.className = 'diag-verdict ' + out.cls;
      badge.textContent = out.verdict;

      var title = document.createElement('h3');
      title.tabIndex = -1;
      title.textContent = out.title;

      var desc = document.createElement('p');
      desc.className = 'diag-desc';
      desc.textContent = out.desc;

      var list = document.createElement('ul');
      list.className = 'diag-why';
      out.why.forEach(function (line) {
        var li = document.createElement('li');
        li.innerHTML = line;
        list.appendChild(li);
      });

      var actions = document.createElement('div');
      actions.className = 'diag-actions';
      out.actions.forEach(function (btn) {
        btn = smsFor(btn);
        var a = document.createElement('a');
        a.className = 'btn ' + (btn.style === 'primary' ? 'btn-primary' : btn.style === 'sms' ? 'btn-sms' : 'btn-outline');
        a.href = btn.href;
        a.textContent = btn.label;
        if (btn.blank) {
          a.target = '_blank';
          a.rel = 'noopener';
        }
        actions.appendChild(a);
      });

      var reset = document.createElement('button');
      reset.type = 'button';
      reset.className = 'diag-reset';
      reset.textContent = '다시 진단하기';
      reset.addEventListener('click', function () {
        answers = {};
        result.innerHTML = '';
        showStep(0);
        var first = steps[0].querySelector('.diag-opt');
        if (first) first.focus();
      });

      result.innerHTML = '';
      result.appendChild(badge);
      result.appendChild(title);
      result.appendChild(desc);
      result.appendChild(list);
      result.appendChild(actions);
      result.appendChild(reset);

      paintBars();
      if (counter) counter.textContent = '결과';
      title.focus({ preventScroll: true });
    }

    Array.prototype.forEach.call(diag.querySelectorAll('.diag-opt'), function (opt) {
      opt.addEventListener('click', function () {
        var q = opt.getAttribute('data-q');
        var stepIndex = steps.indexOf(opt.closest('.diag-step'));
        answers[q] = opt.getAttribute('data-v');

        if (stepIndex === steps.length - 1) {
          showResult();
          return;
        }
        showStep(stepIndex + 1);
      });
    });

    Array.prototype.forEach.call(diag.querySelectorAll('[data-back]'), function (back) {
      back.addEventListener('click', function () {
        var stepIndex = steps.indexOf(back.closest('.diag-step'));
        showStep(Math.max(0, stepIndex - 1));
      });
    });

    showStep(0);
  });
})();

/* =========================================================
   BLOG — 카테고리 필터 (/blog)
   data-filter="all" | 카테고리 슬러그
   카드에는 data-cats="self-open fee" 처럼 공백으로 구분해 넣습니다.
   ========================================================= */
(function () {
  var bar = document.querySelector('[data-blog-filter]');
  if (!bar) return;

  var chips = Array.prototype.slice.call(bar.querySelectorAll('.bchip'));
  var cards = Array.prototype.slice.call(document.querySelectorAll('[data-cats]'));
  var count = document.querySelector('[data-blog-count]');
  var empty = document.querySelector('[data-blog-empty]');

  function apply(filter) {
    var shown = 0;
    cards.forEach(function (card) {
      var cats = (card.getAttribute('data-cats') || '').split(/\s+/);
      var hit = filter === 'all' || cats.indexOf(filter) !== -1;
      card.classList.toggle('is-hidden', !hit);
      if (hit) shown += 1;
    });
    chips.forEach(function (chip) {
      chip.setAttribute('aria-pressed', chip.getAttribute('data-filter') === filter ? 'true' : 'false');
    });
    if (count) count.textContent = shown;
    if (empty) empty.hidden = shown !== 0;
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      apply(chip.getAttribute('data-filter'));
    });
  });

  apply('all');
})();

/* =========================================================
   개통 자격진단 신청 폼 (#qualify)
   선택 내용을 문자(sms:) 본문으로 자동 정리합니다.
   ========================================================= */
(function () {
  'use strict';

  var form = document.querySelector('[data-qualify]');
  if (!form) return;

  var bodyEl = document.getElementById('qpBody');
  var sendEl = document.getElementById('qpSend');
  var copyEl = document.getElementById('qpCopy');
  var filledEl = document.getElementById('qpFilled');
  var resetEl = document.getElementById('qpReset');
  var nameEl = document.getElementById('qfName');
  var regionEl = document.getElementById('qfRegion');
  var planEl = document.getElementById('qfPlan');
  var PHONE = '01077034456';
  var GROUPS = [
    { name: 'qCarrier', label: '현재 통신사' },
    { name: 'qCert', label: '간편인증서' },
    { name: 'qMsafer', label: '엠세이퍼 제한' },
    { name: 'qUnpaid', label: '미납·스패머' },
    { name: 'qTime', label: '연락 시간' }
  ];
  var TOTAL = GROUPS.length + 2;
  var COPY_LABEL = '📋 카톡 복사용 요약 복사';

  function picked(name) {
    var el = form.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : '';
  }

  function buildText() {
    var name = nameEl ? nameEl.value.trim() : '';
    var region = regionEl ? regionEl.value.trim() : '';
    var lines = ['[새봄통신 개통 자격진단]'];
    lines.push('이름: ' + (name || '미입력'));
    lines.push('지역: ' + (region || '미입력'));
    if (planEl && planEl.value.trim()) lines.push('희망 요금제: ' + planEl.value.trim());
    GROUPS.forEach(function (g) {
      lines.push(g.label + ': ' + (picked(g.name) || '미선택'));
    });
    lines.push('');
    lines.push('지금 조건으로 개통 가능한지 확인 부탁드립니다.');
    return inflowTag(lines.join('\n'));
  }

  function update() {
    var text = buildText();
    if (bodyEl) bodyEl.textContent = text;
    if (sendEl) sendEl.setAttribute('href', 'sms:' + PHONE + '?body=' + encodeURIComponent(text));

    var n = 0;
    if (nameEl && nameEl.value.trim()) n++;
    if (regionEl && regionEl.value.trim()) n++;
    GROUPS.forEach(function (g) { if (picked(g.name)) n++; });
    if (filledEl) filledEl.textContent = n + ' / ' + TOTAL + ' 항목 입력';
  }

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', 'readonly');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function flash(message) {
    if (!copyEl) return;
    copyEl.textContent = message;
    window.setTimeout(function () { copyEl.textContent = COPY_LABEL; }, 2200);
  }


  /* ---- 개인정보 수집·이용 안내 동의 (2026-12-18) ---- */
  var consentEl = document.getElementById('qfConsent');
  var consentBox = document.getElementById('qfConsentBox');
  var consentMsg = document.getElementById('qfConsentMsg');

  function ensureConsent() {
    if (!consentEl) return true;
    if (consentEl.checked) return true;
    if (consentMsg) consentMsg.hidden = false;
    if (consentBox) {
      consentBox.classList.add('is-warn');
      if (consentBox.scrollIntoView) {
        try { consentBox.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
      }
    }
    try { consentEl.focus({ preventScroll: true }); } catch (e) { consentEl.focus(); }
    return false;
  }

  if (consentEl) {
    consentEl.addEventListener('change', function () {
      if (consentEl.checked) {
        if (consentMsg) consentMsg.hidden = true;
        if (consentBox) consentBox.classList.remove('is-warn');
      }
    });
  }
  if (sendEl) {
    sendEl.addEventListener('click', function (e) {
      if (!ensureConsent()) e.preventDefault();
    });
  }

  if (copyEl) {
    copyEl.addEventListener('click', function (e) {
      if (!ensureConsent()) { e.preventDefault(); return; }
      var text = bodyEl ? bodyEl.textContent : buildText();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          flash('✅ 복사했어요 — 카톡에 붙여넣기');
        }, function () {
          flash(legacyCopy(text) ? '✅ 복사했어요 — 카톡에 붙여넣기' : '⚠️ 길게 눌러 직접 복사해 주세요');
        });
      } else {
        flash(legacyCopy(text) ? '✅ 복사했어요 — 카톡에 붙여넣기' : '⚠️ 길게 눌러 직접 복사해 주세요');
      }
    });
  }

  if (resetEl) {
    resetEl.addEventListener('click', function () {
      form.reset();
      update();
      if (consentMsg) consentMsg.hidden = true;
      if (consentBox) consentBox.classList.remove('is-warn');
      if (nameEl) nameEl.focus();
    });
  }

  form.addEventListener('input', update);
  form.addEventListener('change', update);
  update();
})();

/* =========================================================
   파트너 수입 시뮬레이터 (#simulator)
   현금형(개통 정산) vs 요금형(유지 정산) — 모두 가정치
   ========================================================= */
(function () {
  'use strict';

  var box = document.querySelector('[data-sim]');
  if (!box) return;

  var pkg = parseInt(box.getAttribute('data-pkg'), 10) || 1160000;
  var MAX_MONTH = 300;
  var PERIODS = [1, 12, 24, 36];

  var count = document.getElementById('simCount');
  var charge = document.getElementById('simCharge');
  var rate = document.getElementById('simRate');
  var keep = document.getElementById('simKeep');
  if (!count || !charge || !rate || !keep) return;

  function won(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }
  function num(n) { return Math.round(n).toLocaleString('ko-KR'); }

  function paintFill(el) {
    var min = parseFloat(el.min);
    var max = parseFloat(el.max);
    var v = parseFloat(el.value);
    var pct = max > min ? (v - min) / (max - min) * 100 : 0;
    el.style.setProperty('--fill', pct.toFixed(2) + '%');
  }

  function paybackOf(series) {
    for (var i = 0; i < series.length; i++) {
      if (series[i] >= pkg) return i + 1;
    }
    return null;
  }

  function render() {
    var n = parseFloat(count.value);
    var c = parseFloat(charge.value);
    var rateVal = parseFloat(rate.value);
    var r = rateVal / 100;
    var keepVal = parseFloat(keep.value);
    var k = keepVal / 100;

    var monthlyCash = n * c * r;
    var base = 0;
    var cashSum = 0;
    var feeSum = 0;
    var cashSeries = [];
    var feeSeries = [];

    for (var m = 1; m <= MAX_MONTH; m++) {
      base = base * k + n;
      cashSum += monthlyCash;
      feeSum += base * c * r;
      cashSeries.push(cashSum);
      feeSeries.push(feeSum);
    }

    var feeMonth = feeSeries[MAX_MONTH - 1] - (feeSeries[MAX_MONTH - 2] || 0);

    var oCount = document.getElementById('simCountOut');
    var oCharge = document.getElementById('simChargeOut');
    var oRate = document.getElementById('simRateOut');
    var oKeep = document.getElementById('simKeepOut');
    if (oCount) oCount.textContent = n + '건';
    if (oCharge) oCharge.textContent = num(c) + '원';
    if (oRate) oRate.textContent = (rateVal % 1 === 0 ? rateVal : rateVal.toFixed(1)) + '%';
    if (oKeep) oKeep.textContent = keepVal + '%';

    var cashMonthEl = document.getElementById('simCashMonth');
    var feeMonthEl = document.getElementById('simFeeMonth');
    if (cashMonthEl) cashMonthEl.textContent = num(monthlyCash);
    if (feeMonthEl) feeMonthEl.textContent = num(feeMonth);

    PERIODS.forEach(function (p) {
      var cashCell = document.getElementById('simCash' + p);
      var feeCell = document.getElementById('simFee' + p);
      var cashVal = cashSeries[p - 1];
      var feeVal = feeSeries[p - 1];
      if (cashCell) cashCell.textContent = won(cashVal);
      if (feeCell) feeCell.textContent = won(feeVal);

      var rowMax = Math.max(cashVal, feeVal);
      var barCash = document.getElementById('simBarCash' + p);
      var barFee = document.getElementById('simBarFee' + p);
      if (barCash) barCash.style.width = (rowMax > 0 ? Math.max(cashVal / rowMax * 100, cashVal > 0 ? 2 : 0) : 0).toFixed(1) + '%';
      if (barFee) barFee.style.width = (rowMax > 0 ? Math.max(feeVal / rowMax * 100, feeVal > 0 ? 2 : 0) : 0).toFixed(1) + '%';
    });

    var payCash = paybackOf(cashSeries);
    var payFee = paybackOf(feeSeries);
    var payCashEl = document.getElementById('simPayCash');
    var payFeeEl = document.getElementById('simPayFee');
    if (payCashEl) payCashEl.textContent = payCash ? payCash + '개월째' : '300개월 내 어려움';
    if (payFeeEl) payFeeEl.textContent = payFee ? payFee + '개월째' : '300개월 내 어려움';

    paintFill(count);
    paintFill(charge);
    paintFill(rate);
    paintFill(keep);
  }

  [count, charge, rate, keep].forEach(function (el) {
    el.addEventListener('input', render);
    el.addEventListener('change', render);
  });

  render();
})();

/* =========================================================
   2026-12-18 추가 — 셀프개통 가이드 (/guide/self-open)
   지금 시각으로 접수 가능 여부를 표시합니다.
   기준: 신규 08:00~21:50 / 번호이동 월~토 10:00~19:50 (개통 화면 안내)
   ========================================================= */
(function () {
  'use strict';

  var card = document.querySelector('[data-open-clock]');
  if (!card) return;

  var stateEl = card.querySelector('[data-live-state]');
  var subEl = card.querySelector('[data-live-sub]');
  var newEl = document.getElementById('liveNew');
  var moveEl = document.getElementById('liveMove');

  var NEW_OPEN = 8 * 60;
  var NEW_CLOSE = 21 * 60 + 50;
  var MOVE_OPEN = 10 * 60;
  var MOVE_CLOSE = 19 * 60 + 50;

  function inRange(t, from, to) {
    return t >= from && t < to;
  }

  function setRow(li, ok, from, to) {
    if (!li) return;
    var strong = li.querySelector('strong');
    if (!strong) return;
    strong.textContent = pad(Math.floor(from / 60)) + ':' + pad(from % 60) +
      ' ~ ' + pad(Math.floor(to / 60)) + ':' + pad(to % 60);
    strong.classList.toggle('sg-ok', ok);
    strong.classList.toggle('sg-no', !ok);
  }

  function pad(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function render() {
    var parts = kstParts();
    var t = parts.t;
    var day = parts.day; /* 0 = 일요일 */
    var okNew = inRange(t, NEW_OPEN, NEW_CLOSE);
    var okMove = inRange(t, MOVE_OPEN, MOVE_CLOSE) && day !== 0;

    setRow(newEl, okNew, NEW_OPEN, NEW_CLOSE);
    setRow(moveEl, okMove, MOVE_OPEN, MOVE_CLOSE);

    if (stateEl) {
      stateEl.textContent = (okNew || okMove) ? '지금 접수 가능' : '지금은 접수 시간 아님';
      stateEl.classList.toggle('is-closed', !(okNew || okMove));
    }

    if (subEl) {
      var msg;
      if (okNew && okMove) {
        msg = '지금 시각 기준 신규개통·번호이동 모두 접수 가능합니다.';
      } else if (okNew && day === 0) {
        msg = '일요일은 번호이동 접수가 없습니다. 지금은 신규개통만 접수됩니다.';
      } else if (okNew) {
        msg = '지금은 신규개통만 접수됩니다. 번호이동은 10:00부터 접수됩니다.';
      } else if (t < NEW_OPEN) {
        msg = '지금은 접수 시간이 아닙니다. 신규개통은 오늘 08:00부터 접수됩니다.';
      } else {
        msg = '지금은 접수 시간이 아닙니다. 신규개통은 내일 08:00부터 접수됩니다.';
      }
      subEl.textContent = msg + ' (한국 시간 기준 · 문자·카톡 상담은 시간과 상관없이 접수됩니다.)';
    }
  }

  /* 방문자 시간대와 상관없이 한국 시간(Asia/Seoul) 기준으로 계산합니다. */
  function kstParts() {
    try {
      var fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Seoul', hour12: false,
        weekday: 'short', hour: '2-digit', minute: '2-digit'
      });
      var bag = {};
      fmt.formatToParts(new Date()).forEach(function (part) {
        bag[part.type] = part.value;
      });
      var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      var hour = parseInt(bag.hour, 10) % 24;
      return { t: hour * 60 + parseInt(bag.minute, 10), day: days[bag.weekday] };
    } catch (e) {
      var d = new Date();
      return { t: d.getHours() * 60 + d.getMinutes(), day: d.getDay() };
    }
  }

  render();
  window.setInterval(render, 30000);
})();

/* =========================================================
   2026-12-18 추가 — 파트너 복제 데모 (/dealers/sample)
   이름·지역·번호를 넣으면 미리보기와 sms: 링크가 즉시 바뀝니다.
   입력값은 서버로 보내지 않습니다.
   ========================================================= */
(function () {
  'use strict';

  var root = document.querySelector('[data-dealer-demo]');
  if (!root) return;

  var nameEl = root.querySelector('[data-dl-name]');
  var regionEl = root.querySelector('[data-dl-region]');
  var phoneEl = root.querySelector('[data-dl-phone]');
  var brandEl = root.querySelector('[data-dl-brand]');
  var nameOuts = root.querySelectorAll('[data-dl-name-out], [data-dl-name-out2]');
  var regionOuts = root.querySelectorAll('[data-dl-region-out], [data-dl-region-out2]');
  var smsEl = root.querySelector('[data-dl-sms]');
  var fillBtn = root.querySelector('[data-dl-fill]');
  var resetBtn = root.querySelector('[data-dl-reset]');

  var DEFAULT_TEL = '01077034456';

  function clean(value, max) {
    return (value || '').replace(/\s+/g, ' ').trim().slice(0, max);
  }

  function digitsOf(value) {
    return (value || '').replace(/[^0-9]/g, '').slice(0, 11);
  }

  function brandOf(name) {
    if (!name) return '○○통신';
    return /(통신|텔레콤|모바일|폰)$/.test(name) ? name : name + '통신';
  }

  function render() {
    var name = clean(nameEl.value, 12);
    var region = clean(regionEl.value, 16);
    var tel = digitsOf(phoneEl.value);
    var useTel = tel.length >= 10 ? tel : DEFAULT_TEL;

    if (brandEl) brandEl.textContent = brandOf(name);

    Array.prototype.forEach.call(nameOuts, function (el) {
      el.textContent = name || '○○○';
    });
    Array.prototype.forEach.call(regionOuts, function (el) {
      el.textContent = region || '○○';
    });

    if (smsEl) {
      var body = inflowTag('[새봄통신 개통예약]\n' +
        '지역:' + region + '\n' +
        '방식(셀프/방문):\n' +
        '통신망(KT/LG):');
      smsEl.setAttribute('href', 'sms:' + useTel + '?body=' + encodeURIComponent(body));
      smsEl.textContent = tel.length >= 10 ? '📱 문자로 개통예약' : '📱 문자로 개통예약 (번호 입력 전)';
    }
  }

  function formatPhone() {
    var d = digitsOf(phoneEl.value);
    if (d.length === 11) phoneEl.value = d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
    else if (d.length === 10) phoneEl.value = d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
  }

  [nameEl, regionEl, phoneEl].forEach(function (el) {
    el.addEventListener('input', render);
    el.addEventListener('change', render);
  });
  phoneEl.addEventListener('blur', function () {
    formatPhone();
    render();
  });

  if (fillBtn) {
    fillBtn.addEventListener('click', function () {
      nameEl.value = '행복';
      regionEl.value = '파주 금촌';
      phoneEl.value = '010-1234-5678';
      render();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      nameEl.value = '';
      regionEl.value = '';
      phoneEl.value = '';
      render();
    });
  }

  render();
})();

/* =========================================================
   2026-12-18 추가 — /plans 요금제 3단 필터
   data-pgroup(net·type·data) 버튼 × data-plan 카드
   ========================================================= */
(function () {
  'use strict';

  var root = document.querySelector('[data-planfilter]');
  if (!root) return;

  var cards = Array.prototype.slice.call(document.querySelectorAll('[data-plan]'));
  var countEl = document.querySelector('[data-plan-count]');
  var emptyEl = document.querySelector('[data-plan-empty]');
  var resetEl = document.querySelector('[data-plan-reset]');
  var groups = Array.prototype.slice.call(root.querySelectorAll('[data-pgroup]'));
  var state = { net: 'all', type: 'all', data: 'all' };

  function apply() {
    var shown = 0;
    cards.forEach(function (card) {
      var hit = true;
      for (var key in state) {
        if (!Object.prototype.hasOwnProperty.call(state, key)) continue;
        if (state[key] !== 'all' && card.getAttribute('data-' + key) !== state[key]) {
          hit = false;
          break;
        }
      }
      card.classList.toggle('is-hidden', !hit);
      if (hit) shown += 1;
    });

    if (countEl) countEl.textContent = String(shown);
    if (emptyEl) emptyEl.hidden = shown !== 0;

    groups.forEach(function (g) {
      var key = g.getAttribute('data-pgroup');
      Array.prototype.forEach.call(g.querySelectorAll('[data-pval]'), function (btn) {
        btn.setAttribute('aria-pressed', btn.getAttribute('data-pval') === state[key] ? 'true' : 'false');
      });
    });
  }

  groups.forEach(function (g) {
    var key = g.getAttribute('data-pgroup');
    Array.prototype.forEach.call(g.querySelectorAll('[data-pval]'), function (btn) {
      btn.addEventListener('click', function () {
        state[key] = btn.getAttribute('data-pval');
        apply();
      });
    });
  });

  if (resetEl) {
    resetEl.addEventListener('click', function () {
      state = { net: 'all', type: 'all', data: 'all' };
      apply();
    });
  }

  apply();
})();

/* =========================================================
   2026-12-18 추가 — /guide/errors 오류 검색 + 분류 탭
   ========================================================= */
(function () {
  'use strict';

  var panel = document.querySelector('[data-err]');
  if (!panel) return;

  var input = panel.querySelector('[data-err-input]');
  var cards = Array.prototype.slice.call(document.querySelectorAll('[data-err-card]'));
  var tabs = Array.prototype.slice.call(panel.querySelectorAll('[data-err-cat]'));
  var chips = Array.prototype.slice.call(panel.querySelectorAll('[data-err-kw]'));
  var countEl = panel.querySelector('[data-err-count]');
  var emptyEl = document.querySelector('[data-err-empty]');
  var resetEl = panel.querySelector('[data-err-reset]');
  var cat = 'all';
  var haystack = cards.map(function (card) {
    return (card.textContent + ' ' + (card.getAttribute('data-kw') || '')).toLowerCase().replace(/\s+/g, ' ');
  });

  function tokens() {
    return (input && input.value ? input.value : '').toLowerCase().replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  }

  function apply() {
    var words = tokens();
    var shown = 0;
    cards.forEach(function (card, i) {
      var hit = cat === 'all' || card.getAttribute('data-cat') === cat;
      if (hit) {
        for (var w = 0; w < words.length; w++) {
          if (haystack[i].indexOf(words[w]) === -1) { hit = false; break; }
        }
      }
      card.classList.toggle('is-hidden', !hit);
      if (hit) shown += 1;
    });

    if (countEl) countEl.textContent = String(shown);
    if (emptyEl) emptyEl.hidden = shown !== 0;
    tabs.forEach(function (tab) {
      tab.setAttribute('aria-pressed', tab.getAttribute('data-err-cat') === cat ? 'true' : 'false');
    });
    chips.forEach(function (c) {
      var on = words.length === 1 && words[0] === (c.getAttribute('data-err-kw') || '').toLowerCase();
      c.classList.toggle('is-on', on);
    });
  }

  if (input) {
    input.addEventListener('input', apply);
    input.addEventListener('search', apply);
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      cat = tab.getAttribute('data-err-cat');
      apply();
    });
  });

  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      var kw = c.getAttribute('data-err-kw') || '';
      if (input) {
        input.value = (input.value.trim().toLowerCase() === kw.toLowerCase()) ? '' : kw;
        apply();
      }
    });
  });

  if (resetEl) {
    resetEl.addEventListener('click', function () {
      cat = 'all';
      if (input) input.value = '';
      apply();
    });
  }

  /* 해시로 들어온 검색어(#find?q=미납)도 받습니다 */
  function fromHash() {
    var h = (location.hash || '').replace(/^#/, '');
    if (h.indexOf('find?') !== 0) return;
    try {
      var q = new URLSearchParams(h.slice(5)).get('q');
      if (q && input) { input.value = q; apply(); }
    } catch (e) { /* 무시 */ }
  }
  fromHash();
  apply();
})();

/* =========================================================
   2026-12-18 추가 — /plans → #apply?plan=요금제명
   자격진단(#qualify)에 요금제 이름을 자동으로 담습니다.
   ========================================================= */
(function () {
  'use strict';

  var box = document.getElementById('qfPlanBox');
  var nameEl = document.getElementById('qfPlanName');
  var inputEl = document.getElementById('qfPlan');
  var clearEl = document.getElementById('qfPlanClear');
  if (!box || !nameEl || !inputEl) return;

  function readPlan() {
    var h = (location.hash || '').replace(/^#/, '');
    if (h.indexOf('apply?') !== 0) return '';
    try {
      var plan = new URLSearchParams(h.slice(6)).get('plan');
      return plan ? plan.trim().slice(0, 80) : '';
    } catch (e) {
      return '';
    }
  }

  function paint(value) {
    inputEl.value = value || '';
    nameEl.textContent = value || '';
    box.hidden = !value;
    if (value) {
      var form = document.querySelector('[data-qualify]');
      if (form) form.dispatchEvent(new Event('change', { bubbles: true }));
      var target = document.getElementById('apply') || document.getElementById('qualify');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function sync() {
    var plan = readPlan();
    if (plan) paint(plan);
  }

  if (clearEl) {
    clearEl.addEventListener('click', function () {
      paint('');
      var form = document.querySelector('[data-qualify]');
      if (form) form.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }

  window.addEventListener('hashchange', sync);
  sync();
})();

/* ==== 2026-12-18 closeout: /centers 권역 필터 + 검색 ==== */
(function () {
  'use strict';

  var root = document.querySelector('[data-centerfilter]');
  if (!root) return;

  var cards = Array.prototype.slice.call(document.querySelectorAll('[data-center]'));
  var input = root.querySelector('[data-ct-input]');
  var chips = Array.prototype.slice.call(root.querySelectorAll('[data-ct-grp]'));
  var countEl = root.querySelector('[data-ct-count]');
  var emptyEl = document.querySelector('[data-ct-empty]');
  var resetEl = root.querySelector('[data-ct-reset]');
  var grp = 'all';

  var hay = cards.map(function (card) {
    return (card.textContent + ' ' + (card.getAttribute('data-kw') || ''))
      .toLowerCase().replace(/\s+/g, ' ');
  });

  function tokens() {
    return (input && input.value ? input.value : '')
      .toLowerCase().replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  }

  function apply() {
    var words = tokens();
    var shown = 0;
    cards.forEach(function (card, i) {
      var hit = grp === 'all' || card.getAttribute('data-grp') === grp;
      if (hit) {
        for (var w = 0; w < words.length; w++) {
          if (hay[i].indexOf(words[w]) === -1) { hit = false; break; }
        }
      }
      card.classList.toggle('is-hidden', !hit);
      if (hit) shown += 1;
    });
    if (countEl) countEl.textContent = String(shown);
    if (emptyEl) emptyEl.hidden = shown !== 0;
    chips.forEach(function (chip) {
      chip.setAttribute('aria-pressed', chip.getAttribute('data-ct-grp') === grp ? 'true' : 'false');
    });
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      grp = chip.getAttribute('data-ct-grp');
      apply();
    });
  });

  if (input) {
    input.addEventListener('input', apply);
    input.addEventListener('search', apply);
  }

  if (resetEl) {
    resetEl.addEventListener('click', function () {
      grp = 'all';
      if (input) input.value = '';
      apply();
    });
  }

  apply();
})();

/* ===== SMS-PC-MODAL START (2026-12-18) =====
   PC 문자 예약 안내 팝업 — sms: 링크가 데스크톱 PC에서 무반응이 되지 않도록
   - 모바일/태블릿(Android·iOS UA 또는 터치 + 좁은 화면): 기존처럼 sms: 링크로 문자 앱이 바로 열린다
   - 데스크톱 PC: sms: 이동을 막고, 클릭한 링크의 body= 를 디코딩한 미리보기 + 복사 + 카톡 팝업을 띄운다
   - document 위임 리스너라 자격진단 폼 등에서 동적으로 바뀐 href 도 클릭 시점 값 그대로 반영 */
(function () {
  'use strict';

  if (window.SmsModal) return; // 중복 로드 방지

  var KAKAO = 'https://pf.kakao.com/_DBGeX/chat';
  var DEFAULT_TEL = '01077034456';
  var DEFAULT_BODY = '[새봄통신 개통예약]\n이름:\n지역:\n방식(셀프/방문):\n통신망(KT/LG):';

  var T = {
    eyebrow: '📱 문자 예약 · PC 안내',
    title: 'PC에서는 문자 앱이 바로 열리지 않아요',
    sub: '아래 번호로 문자를 보내시거나, <b>문자 내용 복사</b> 후 카톡에 붙여넣어 주세요.',
    toLabel: '받는 번호',
    copyTel: '번호 복사',
    copyTelDone: '복사됨',
    preview: '문자 내용 미리보기',
    copyBtn: '📋 문자 내용 복사',
    copyBtnDone: '✅ 복사됐어요!',
    kakaoBtn: '💬 카톡으로 바로 보내기',
    note: '휴대폰에서는 문자 앱이 바로 열립니다. PC에서는 번호로 문자 보내시거나 카톡에 그대로 붙여넣어 주세요.',
    copied: '복사됐어요! 카톡에 붙여넣기(Ctrl+V)로 그대로 보내실 수 있어요.',
    copiedTel: '번호가 복사됐어요!',
    copyFail: '복사가 안 됐어요. 미리보기 내용을 직접 선택해 복사해 주세요.',
    kakaoCopied: '문자 내용도 복사했어요. 열린 카톡 창에 붙여넣기(Ctrl+V) 해 주세요.',
    close: '닫기',
    countUnit: '자'
  };

  /* 모바일/태블릿인가? (터치 + 좁은 화면, 또는 Android/iOS UA) */
  function isMobileLike() {
    var ua = navigator.userAgent || '';
    var touch = (navigator.maxTouchPoints || 0) > 0;
    var width = Math.min(window.innerWidth || 9999, (window.screen && window.screen.width) || 9999);
    var uaMobile = /Android|iPhone|iPad|iPod|Windows Phone|IEMobile|Opera Mini|BlackBerry/i.test(ua) ||
      (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1); // iPadOS 데스크톱 UA
    return uaMobile || (touch && width <= 1024);
  }

  /* sms:01077034456?body=... → { tel, body } */
  function parseSms(href) {
    var rest = String(href || '').replace(/^\s*sms:\s*/i, '');
    var q = rest.indexOf('?');
    var num = q === -1 ? rest : rest.slice(0, q);
    var query = q === -1 ? '' : rest.slice(q + 1);
    var body = '';
    if (query) {
      var pairs = query.split('&');
      for (var i = 0; i < pairs.length; i++) {
        var eq = pairs[i].indexOf('=');
        if (eq === -1) continue;
        var key = pairs[i].slice(0, eq).toLowerCase();
        if (key !== 'body' && key !== 'text') continue;
        var raw = pairs[i].slice(eq + 1).replace(/\+/g, ' ');
        try { body = decodeURIComponent(raw); } catch (e) { body = raw; }
        break;
      }
    }
    num = String(num || '').replace(/[^0-9+]/g, '');
    if (!num) num = DEFAULT_TEL;
    if (!body) body = DEFAULT_BODY;
    return { tel: num, body: inflowTag(body) };
  }

  function formatTel(tel) {
    var d = String(tel || '').replace(/[^0-9]/g, '');
    if (d.length === 11) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
    if (d.length === 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    return String(tel || '');
  }

  var modal = null;
  var el = {};
  var current = { tel: DEFAULT_TEL, body: DEFAULT_BODY };
  var lastFocus = null;
  var copyTimer = null;
  var telTimer = null;

  function build() {
    if (modal) return modal;
    modal = document.createElement('div');
    modal.className = 'sms-modal';
    modal.id = 'smsModal';
    modal.hidden = true;
    modal.innerHTML =
      '<div class="sms-modal-backdrop" data-sms-close></div>' +
      '<div class="sms-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="smsModalTitle" aria-describedby="smsModalNote">' +
        '<button type="button" class="sms-modal-x" data-sms-close aria-label="' + T.close + '">×</button>' +
        '<p class="sms-modal-eyebrow">' + T.eyebrow + '</p>' +
        '<h2 class="sms-modal-title" id="smsModalTitle">' + T.title + '</h2>' +
        '<p class="sms-modal-sub">' + T.sub + '</p>' +
        '<div class="sms-modal-to">' +
          '<span class="sms-modal-to-label">' + T.toLabel + '</span>' +
          '<strong class="sms-modal-tel" id="smsModalTel"></strong>' +
          '<button type="button" class="sms-modal-copytel" id="smsModalCopyTel">' + T.copyTel + '</button>' +
        '</div>' +
        '<div class="sms-modal-preview-box">' +
          '<div class="sms-modal-preview-head"><span>' + T.preview + '</span><span class="sms-modal-count" id="smsModalCount"></span></div>' +
          '<pre class="sms-modal-preview" id="smsModalBody" tabindex="0"></pre>' +
        '</div>' +
        '<div class="sms-modal-actions">' +
          '<button type="button" class="sms-modal-btn sms-modal-copy" id="smsModalCopy">' + T.copyBtn + '</button>' +
          '<a class="sms-modal-btn sms-modal-kakao" id="smsModalKakao" href="' + KAKAO + '" target="_blank" rel="noopener">' + T.kakaoBtn + '</a>' +
        '</div>' +
        '<p class="sms-modal-status" id="smsModalStatus" role="status" aria-live="polite"></p>' +
        '<p class="sms-modal-note" id="smsModalNote">' + T.note + '</p>' +
      '</div>';
    document.body.appendChild(modal);

    el.dialog = modal.querySelector('.sms-modal-dialog');
    el.tel = modal.querySelector('#smsModalTel');
    el.copyTel = modal.querySelector('#smsModalCopyTel');
    el.body = modal.querySelector('#smsModalBody');
    el.count = modal.querySelector('#smsModalCount');
    el.copy = modal.querySelector('#smsModalCopy');
    el.kakao = modal.querySelector('#smsModalKakao');
    el.status = modal.querySelector('#smsModalStatus');
    el.x = modal.querySelector('.sms-modal-x');

    modal.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-sms-close]')) { closeModal(); return; }
      if (t.closest('#smsModalCopy')) { doCopyBody(); return; }
      if (t.closest('#smsModalCopyTel')) { doCopyTel(); return; }
    });

    /* 카톡을 열면서 본문도 클립보드에 넣어 바로 붙여넣기(Ctrl+V)만 하면 되게 */
    el.kakao.addEventListener('click', function () {
      copyText(current.body, function (ok) {
        if (ok) setStatus(T.kakaoCopied);
      });
    });

    return modal;
  }

  function setStatus(msg) {
    if (el.status) el.status.textContent = msg || '';
  }

  function copyText(text, cb) {
    var done = cb || function () {};
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-999px';
      ta.style.left = '-999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try { ta.setSelectionRange(0, text.length); } catch (e) {}
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      done(ok);
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
      } catch (e) {
        fallback();
      }
    } else {
      fallback();
    }
  }

  function selectBody() {
    try {
      var range = document.createRange();
      range.selectNodeContents(el.body);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (e) {}
  }

  function doCopyBody() {
    copyText(current.body, function (ok) {
      if (ok) {
        setStatus(T.copied);
        el.copy.textContent = T.copyBtnDone;
        el.copy.classList.add('is-done');
      } else {
        setStatus(T.copyFail);
        selectBody();
      }
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(function () {
        el.copy.textContent = T.copyBtn;
        el.copy.classList.remove('is-done');
        if (el.status && el.status.textContent === T.copied) setStatus('');
      }, 2200);
    });
  }

  function doCopyTel() {
    copyText(formatTel(current.tel), function (ok) {
      setStatus(ok ? T.copiedTel : T.copyFail);
      if (ok) {
        el.copyTel.textContent = T.copyTelDone;
        if (telTimer) clearTimeout(telTimer);
        telTimer = setTimeout(function () { el.copyTel.textContent = T.copyTel; }, 1800);
      }
    });
  }

  function openModal(href, trigger) {
    build();
    var data = parseSms(href);
    current = data;
    lastFocus = trigger || document.activeElement;
    el.tel.textContent = formatTel(data.tel);
    el.body.textContent = data.body;
    el.count.textContent = data.body.length + T.countUnit;
    el.copy.textContent = T.copyBtn;
    el.copy.classList.remove('is-done');
    el.copyTel.textContent = T.copyTel;
    setStatus('');
    modal.hidden = false;
    document.documentElement.classList.add('sms-modal-open');
    try { if (el.x && el.x.focus) el.x.focus(); } catch (e) {}
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.documentElement.classList.remove('sms-modal-open');
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
    lastFocus = null;
  }

  function focusables() {
    if (!el.dialog) return [];
    var nodes = el.dialog.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])');
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      if (!nodes[i].disabled && nodes[i].offsetParent !== null) out.push(nodes[i]);
    }
    return out;
  }

  document.addEventListener('keydown', function (e) {
    if (!modal || modal.hidden) return;
    var key = e.key || '';
    if (key === 'Escape' || key === 'Esc' || e.keyCode === 27) {
      e.preventDefault();
      closeModal();
      return;
    }
    if (key === 'Tab' || e.keyCode === 9) {
      var list = focusables();
      if (!list.length) return;
      var first = list[0];
      var last = list[list.length - 1];
      var active = document.activeElement;
      var inside = el.dialog.contains(active);
      if (e.shiftKey && (active === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    }
  }, false);

  /* 모든 sms: 링크에 일괄 적용 — document 위임 */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (typeof e.button === 'number' && e.button !== 0) return;
    var t = e.target;
    var a = t && t.closest ? t.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (href.slice(0, 4).toLowerCase() !== 'sms:') return;
    if (isMobileLike()) return; /* 모바일/태블릿은 기존처럼 문자 앱이 바로 열린다 */
    e.preventDefault();
    openModal(href, a);
  }, false);

  window.SmsModal = {
    open: openModal,
    close: closeModal,
    parse: parseSms,
    isMobileLike: isMobileLike
  };
})();
/* ===== SMS-PC-MODAL END ===== */


/* ===== MOBILE MENU START (2026-12-18) — 햄버거 드로어 (≤1080px) ===== */
(function () {
  'use strict';
  var toggle = document.getElementById('navToggle');
  var menu = document.getElementById('mobileMenu');
  if (!toggle || !menu) return;

  var body = document.body;
  var backdrop = null;

  function ensureBackdrop() {
    if (backdrop) return backdrop;
    backdrop = document.createElement('div');
    backdrop.className = 'mm-backdrop';
    backdrop.hidden = true;
    body.appendChild(backdrop);
    backdrop.addEventListener('click', function () { close(false); });
    return backdrop;
  }

  function isOpen() {
    return toggle.getAttribute('aria-expanded') === 'true';
  }

  function open() {
    menu.hidden = false;
    menu.classList.add('is-open');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', '메뉴 닫기');
    body.classList.add('menu-open');
    ensureBackdrop().hidden = false;
  }

  function close(returnFocus) {
    if (!isOpen()) return;
    menu.classList.remove('is-open');
    menu.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', '메뉴 열기');
    body.classList.remove('menu-open');
    if (backdrop) backdrop.hidden = true;
    if (returnFocus) toggle.focus();
  }

  toggle.addEventListener('click', function () {
    if (isOpen()) close(false);
    else open();
  });

  menu.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a') : null;
    if (a) close(false);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen()) close(true);
  });

  document.addEventListener('click', function (e) {
    if (!isOpen()) return;
    if (menu.contains(e.target) || toggle.contains(e.target)) return;
    close(false);
  });

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    if (resizeTimer) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      if (window.innerWidth > 1080) close(false);
    }, 120);
  });

  window.SaebomMobileMenu = { open: open, close: close, isOpen: isOpen };
})();
/* ===== MOBILE MENU END ===== */

/* ===== QA-FIX 2026-12-24 START: 모바일·인앱 브라우저 n-telecom 새 탭(_blank) 차단 방지 ===== */
(function () {
  'use strict';
  var UA_RE = /Mobi|Android|iPhone|iPad|KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line|WebView|wv/i;
  var LINK_SEL = 'a[href*="n-telecom.co.kr"]';

  function isMobileOrInApp() {
    if (UA_RE.test(navigator.userAgent || '')) return true;
    return (window.innerWidth || document.documentElement.clientWidth || 0) <= 900;
  }

  function toSelf(a) {
    var t = (a.getAttribute('target') || '').toLowerCase();
    if (t && t !== '_self') a.setAttribute('target', '_self');
  }

  function patchAll() {
    if (!isMobileOrInApp()) return;
    var links = document.querySelectorAll(LINK_SEL);
    for (var i = 0; i < links.length; i++) toSelf(links[i]);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', patchAll);
  } else {
    patchAll();
  }
  window.addEventListener('load', patchAll);
  window.addEventListener('resize', patchAll);
  window.addEventListener('orientationchange', patchAll);

  /* 동적인 href/target 변경(퀴즈 결과 CTA 등)까지 클릭 시점 캡처 단계에서 _self로 보정 */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (typeof e.button === 'number' && e.button !== 0) return;
    if (!isMobileOrInApp()) return;
    var t = e.target;
    var a = t && t.closest ? t.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (href.indexOf('n-telecom.co.kr') === -1) return;
    toSelf(a);
  }, true);
})();
/* ===== QA-FIX 2026-12-24 END ===== */
