/* ============================================================
   LEAD WIDGET + REAL REVIEWS SLOT — 2026-12-20
   1) 10초 체크: 상황 · 요금제 · 유심 칩 → 예상 가능 여부 · 첫 결제 예상 금액 · 주의 한 줄
      결과를 클립보드로 복사(카톡 붙여넣기) + sms: 링크 자동 갱신(PC 는 기존 문자 팝업 연동)
   2) reviews.json 실제 후기만 렌더링 (textContent 만 사용 · XSS 안전 · 빈 배열이면 안내 카드)
      reviews.json 형식: [
        { "name": "표시 이름", "date": "YYYY-MM-DD", "plan": "요금제",
          "situation": "상황", "text": "후기 본문", "benefitNote": "혜택 제공 안내" }
      ]
   ============================================================ */
(function () {
  'use strict';

  var USIM_WON = 8800;

  function comma(n) {
    return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  var PLANS = {
    '12': {
      won: 12100,
      ko: '12,100원 요금제 (300MB · 통화 50분 · 문자 30건)',
      en: '12,100 KRW Basic (300MB · 50 min · 30 texts)'
    },
    '39': {
      won: 39600,
      ko: '39,600원 무제한 (10.3GB + 3Mbps · 통화·문자 기본제공)',
      en: '39,600 KRW Unlimited (10.3GB + 3Mbps)'
    },
    '46': {
      won: 46400,
      ko: 'L망 5G 선불 464 · 46,400원 (20GB+ · 5G 단말기)',
      en: 'L망 5G Prepaid 464 · 20GB+ · 46,400 KRW (5G phone)'
    }
  };

  var TEXT = {
    saebom: {
      head: '[새봄통신 10초 체크 결과]',
      unit: '원',
      sit: {
        unpaid: {
          tone: 'ok',
          badge: '선불 신규개통 가능성 높음',
          title: '타사 미납·정지는 새 번호 신규개통과 별개입니다',
          desc: '통신비 미납·정지는 후불 개통 기준이고, 선불폰은 요금을 먼저 충전하는 방식이라 본인 명의 새 번호로 개통 가능한 경우가 많습니다. 다만 앤텔레콤 자사 미납·엠세이퍼 가입제한·최근 180일 3회선 초과는 별도 확인이 필요합니다.',
          warn: '엠세이퍼 가입제한은 본인이 09:00~22:00에 해제해야 합니다.',
          line: '타사 미납·정지 → 새 번호 신규개통',
          short: '선불 신규개통 가능성 높음 (조건 확인 필요)'
        },
        mnp: {
          tone: 'cond',
          badge: '조건부 가능 — 미납 완납 후',
          title: '번호는 그대로, 미납이 있으면 완납이 먼저입니다',
          desc: '번호이동으로 기존 번호를 유지합니다. 미납이 남아 있으면 완납 후 이동할 수 있고, 최근 3개월 안에 개통·명의변경·번호이동을 했다면 해제 절차가 필요합니다. 기존 회선은 먼저 해지하지 마세요.',
          warn: '번호이동 접수는 월~토 10:00~19:50입니다. 일요일과 신정·설날·추석 당일은 접수되지 않습니다.',
          line: '기존 번호 그대로 번호이동',
          short: '조건부 가능 — 미납 완납·최근 3개월 이력 확인 필요'
        },
        'new': {
          tone: 'ok',
          badge: '신규개통 가능성 높음',
          title: '본인 명의 새 번호로 당일 접수할 수 있습니다',
          desc: '세컨폰을 포함한 신규개통입니다. 최근 180일 이내 3회선 초과 개통, 명의도용 가입제한, 앤텔레콤 자사 미납이 없으면 당일 접수할 수 있습니다.',
          warn: '신규 접수는 매일 08:00~21:50입니다.',
          line: '새 번호·세컨폰 신규개통',
          short: '신규개통 가능성 높음 (별도 확인 필요)'
        }
      },
      warn5g: ' 5G 464는 5G 단말기에서만 사용할 수 있습니다.',
      warnHave: ' 개통 완료 확인 전에는 유심을 꽂지 마세요.',
      usimNone: '유심 8,800원(KT 바로유심·모두의 원칩 기준)이 더해집니다. L망은 다이소 고고비 유심 5,000원을 쓰면 첫 결제가 더 낮아질 수 있습니다(매장 재고에 따라 다름).',
      usimHave: '이미 있는 유심은 0원입니다. 통신망(K망 KT·L망 LG U+)에 맞는 유심인지 먼저 확인하고, 개통 완료 확인 전에는 꽂지 마세요.',
      ask: '→ 가능 여부와 정확한 금액을 확인 부탁드립니다.',
      copied: '결과를 복사했어요. 열린 카톡 창에 붙여넣기(Ctrl+V) 해 주세요.',
      copyFail: '복사가 안 됐어요. 결과 문장을 길게 눌러 직접 복사해 주세요.',
      planLine: function (key) { return '선택한 요금제 · ' + PLANS[key].ko; },
      breakLine: function (p, usimWon) {
        return '요금제 ' + comma(p) + '원 + 유심 ' + (usimWon ? comma(usimWon) + '원' : '0원(보유)');
      },
      summary: function (st, c) {
        return [
          this.head,
          '상황: ' + c.sit.line,
          '요금제: ' + PLANS[st.data].ko,
          '유심: ' + (st.usim === 'none' ? '없음 (+' + comma(USIM_WON) + '원)' : '있음 (0원)'),
          '첫 결제 예상: ' + comma(c.total) + '원 (' + this.breakLine(c.plan.won, c.usimWon) + ')',
          '예상: ' + c.sit.short,
          '주의: ' + c.warn,
          this.ask
        ].join('\n');
      }
    },

    phoneunni: {
      head: '[개통하는 언니 10초 체크 결과]',
      unit: '원',
      sit: {
        unpaid: {
          tone: 'ok',
          badge: '선불 신규개통 가능성 높아요',
          title: '타사 미납·정지는 새 번호로 다시 시작할 수 있어요',
          desc: '통신비 미납·정지는 후불 기준이라, 요금을 먼저 충전하는 선불폰은 본인 명의 새 번호로 개통되는 경우가 많아요. 앤텔레콤 자사 미납·엠세이퍼 가입제한·최근 180일 3회선 초과는 따로 확인이 필요해요.',
          warn: '엠세이퍼 가입제한은 본인이 09:00~22:00에 해제해야 해요.',
          line: '타사 미납·정지 → 새 번호 신규개통',
          short: '선불 신규개통 가능성 높아요 (조건 확인 필요)'
        },
        mnp: {
          tone: 'cond',
          badge: '조건부 가능 — 미납 완납 후',
          title: '기존 번호 그대로, 미납은 완납이 먼저예요',
          desc: '번호이동으로 쓰던 번호를 그대로 유지해요. 미납이 남아 있으면 완납 후 이동할 수 있고, 최근 3개월 안에 개통·명의변경·번호이동을 했으면 해제 절차가 필요해요. 기존 회선은 먼저 해지하지 마세요.',
          warn: '번호이동 접수는 월~토 10:00~19:50이에요. 일요일·신정·설날·추석 당일은 접수가 안 돼요.',
          line: '기존 번호 그대로 번호이동',
          short: '조건부 가능 — 미납 완납·최근 3개월 이력 확인 필요'
        },
        'new': {
          tone: 'ok',
          badge: '신규개통 가능성 높아요',
          title: '본인 명의 새 번호로 오늘 접수할 수 있어요',
          desc: '세컨폰을 포함한 신규개통이에요. 최근 180일 3회선 초과 개통, 명의도용 가입제한, 앤텔레콤 자사 미납이 없으면 당일 접수돼요.',
          warn: '신규 접수는 매일 08:00~21:50이에요.',
          line: '새 번호·세컨폰 신규개통',
          short: '신규개통 가능성 높아요 (별도 확인 필요)'
        }
      },
      warn5g: ' 5G 464는 5G 단말기에서만 쓸 수 있어요.',
      warnHave: ' 개통 완료 확인 전에는 유심을 꽂지 마세요.',
      usimNone: '유심 8,800원(KT 바로유심·모두의 원칩 기준)이 더해져요. L망은 다이소 고고비 유심 5,000원을 쓰면 첫 결제가 더 낮아질 수 있어요(매장 재고에 따라 달라요).',
      usimHave: '이미 있는 유심은 0원이에요. 통신망(K망 KT·L망 LG U+)에 맞는 유심인지 먼저 확인하고, 개통 완료 확인 전에는 꽂지 마세요.',
      ask: '→ 이 상황으로 개통 가능한지, 정확한 금액 확인 부탁해요!',
      copied: '결과를 복사했어요! 열린 카톡 창에 붙여넣기(Ctrl+V) 해 주세요.',
      copyFail: '복사가 안 됐어요. 결과 문장을 길게 눌러 직접 복사해 주세요.',
      planLine: function (key) { return '선택한 요금제 · ' + PLANS[key].ko; },
      breakLine: function (p, usimWon) {
        return '요금제 ' + comma(p) + '원 + 유심 ' + (usimWon ? comma(usimWon) + '원' : '0원(보유)');
      },
      summary: function (st, c) {
        return [
          this.head,
          '상황: ' + c.sit.line,
          '요금제: ' + PLANS[st.data].ko,
          '유심: ' + (st.usim === 'none' ? '없음 (+' + comma(USIM_WON) + '원)' : '있음 (0원)'),
          '첫 결제 예상: ' + comma(c.total) + '원 (' + this.breakLine(c.plan.won, c.usimWon) + ')',
          '예상: ' + c.sit.short,
          '주의: ' + c.warn,
          this.ask
        ].join('\n');
      }
    },

    hellousim: {
      head: '[HelloUSIM 10-SECOND CHECK]',
      unit: 'KRW',
      sit: {
        arc: {
          tone: 'ok',
          badge: 'Online self-activation possible · 온라인 셀프개통 가능',
          title: 'ARC + Korean verification — you can activate online',
          desc: 'With your ARC and a Korean bank account or identity verification (Kakao, Toss, PASS, bank certificate), you can activate online. No Korean verification yet? Bring your ARC to our Paju Geumchon branch.',
          descKr: 'ARC와 한국 은행 계좌 또는 본인인증(카카오·토스·PASS·은행 인증서)이 있으면 온라인 셀프개통이 가능해요. 없으면 ARC를 들고 파주 금촌 매장에서 개통하세요.',
          warn: 'New activation: every day 08:00–21:50 (KST). · 신규 접수 매일 08:00~21:50.',
          line: 'ARC + Korean verification (online possible)',
          short: 'Online self-activation possible (conditional)'
        },
        passport: {
          tone: 'cond',
          badge: 'Branch visit required · 매장 방문 필요 (90일)',
          title: 'Passport only — visit our Paju Geumchon branch in person',
          desc: 'Passport-only registration must be done in person with your original passport. Lines opened with a passport are limited to 90 days — update to your ARC when it arrives. Message us on KakaoTalk first to check your visa type and available plans.',
          descKr: '여권만 있으면 파주 금촌 매장에 여권 원본을 들고 직접 방문해야 해요. 여권으로 개통한 회선은 90일 규정이 있고, ARC가 나오면 정보를 바꿔야 해요. 먼저 카톡으로 비자 종류와 가능한 요금제를 확인해 주세요.',
          warn: 'Passport only → Paju Geumchon branch visit · 90-day limit · 여권만 보유 시 파주 금촌 매장 방문 · 90일 규정.',
          line: 'Passport only (branch visit, 90-day rule)',
          short: 'Branch visit required (90-day rule)'
        }
      },
      warn5g: ' 5G Prepaid 464 requires a 5G phone. · 5G 464는 5G 단말기에서만.',
      warnHave: ' Do not insert the SIM before activation is confirmed. · 개통 완료 확인 전 유심 장착 금지',
      usimNone: 'SIM 8,800 KRW (KT 바로유심 / 모두의 원칩 기준). An L망 Daiso Gogo-bi SIM (5,000 KRW) may lower your first payment — stock varies by store. · 유심 8,800원, L망은 다이소 고고비 5,000원도 가능',
      usimHave: 'SIM you already have — 0 KRW. Check it matches your network (K망 KT / L망 LG U+), and do not insert it before activation is confirmed. · 보유 유심 0원, 망 확인 후 개통 완료 뒤 장착',
      ask: '→ Please confirm eligibility and the exact amount.',
      copied: 'Copied! Paste it (Ctrl+V) into the KakaoTalk window that opened. · 복사했어요, 열린 카톡 창에 붙여넣기 해 주세요.',
      copyFail: 'Copy failed. Press and hold the result text to copy it manually. · 복사가 안 됐어요. 결과 문장을 길게 눌러 복사해 주세요.',
      planLine: function (key) { return 'Selected plan · ' + PLANS[key].en; },
      breakLine: function (p, usimWon) {
        return 'Plan ' + comma(p) + ' + SIM ' + (usimWon ? comma(usimWon) + ' KRW' : '0 KRW (already have)');
      },
      summary: function (st, c) {
        return [
          this.head,
          'Situation: ' + c.sit.line,
          'Plan: ' + PLANS[st.data].en,
          'SIM: ' + (st.usim === 'none' ? 'not yet (+' + comma(USIM_WON) + ' KRW)' : 'already have (0 KRW)'),
          'First payment: ~' + comma(c.total) + ' KRW (' + this.breakLine(c.plan.won, c.usimWon) + ')',
          'Result: ' + c.sit.short,
          'Note: ' + c.warn,
          this.ask
        ].join('\n');
      }
    }
  };

  function copyText(text, cb) {
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        ta.style.left = '-1000px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        document.body.removeChild(ta);
        cb(!!ok);
      } catch (e2) {
        cb(false);
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { cb(true); }, fallback);
    } else {
      fallback();
    }
  }

  function initWidget(root) {
    var brand = root.getAttribute('data-lr-brand') || 'saebom';
    var cfg = TEXT[brand] || TEXT.saebom;
    var phone = root.getAttribute('data-lr-phone') || '';
    var kakao = root.getAttribute('data-lr-kakao') || '';
    var state = { situation: null, data: null, usim: null };

    var chips = Array.prototype.slice.call(root.querySelectorAll('.lr-chip'));
    var result = root.querySelector('[data-lr-result]');
    var ph = root.querySelector('[data-lr-ph]');
    var bodyEl = root.querySelector('[data-lr-body]');
    var badge = root.querySelector('[data-lr-badge]');
    var title = root.querySelector('[data-lr-title]');
    var desc = root.querySelector('[data-lr-desc]');
    var planEl = root.querySelector('[data-lr-plan]');
    var totalEl = root.querySelector('[data-lr-total]');
    var unitEl = root.querySelector('[data-lr-total-unit]');
    var breakEl = root.querySelector('[data-lr-break]');
    var noteEl = root.querySelector('[data-lr-usimnote]');
    var warnEl = root.querySelector('[data-lr-warn]');
    var kakaoBtn = root.querySelector('[data-lr-kakao-btn]');
    var smsBtn = root.querySelector('[data-lr-sms-btn]');
    var status = root.querySelector('[data-lr-copy-status]');

    if (unitEl) unitEl.textContent = cfg.unit;
    if (kakaoBtn && kakao) kakaoBtn.setAttribute('href', kakao);

    function smsHref(text) {
      return 'sms:' + phone + '?body=' + encodeURIComponent(text);
    }

    function current() {
      var sit = state.situation ? cfg.sit[state.situation] : null;
      var plan = state.data ? PLANS[state.data] : null;
      var usimWon = state.usim === 'none' ? USIM_WON : 0;
      var total = plan ? plan.won + usimWon : 0;
      var warn = sit ? sit.warn + (state.data === '46' ? cfg.warn5g : '') + cfg.warnHave : '';
      return { sit: sit, plan: plan, usimWon: usimWon, total: total, warn: warn, ready: !!(sit && plan && state.usim) };
    }

    function update() {
      var c = current();
      if (status && status.textContent) status.textContent = '';

      for (var i = 0; i < chips.length; i++) {
        var ch = chips[i];
        var g = ch.getAttribute('data-lr-group');
        ch.setAttribute('aria-pressed', state[g] === ch.getAttribute('data-lr-value') ? 'true' : 'false');
      }

      if (!ph || !bodyEl) return;
      if (!c.ready) {
        ph.hidden = false;
        bodyEl.hidden = true;
        if (result) result.classList.remove('tone-cond');
        return;
      }

      ph.hidden = true;
      bodyEl.hidden = false;
      if (result) result.classList.toggle('tone-cond', c.sit.tone === 'cond');
      if (badge) badge.textContent = c.sit.badge;
      if (title) title.textContent = c.sit.title;
      if (desc) desc.textContent = c.sit.desc + (c.sit.descKr ? '\n' + c.sit.descKr : '');
      if (planEl) planEl.textContent = cfg.planLine(state.data);
      if (totalEl) totalEl.textContent = comma(c.total);
      if (breakEl) breakEl.textContent = cfg.breakLine(c.plan.won, c.usimWon);
      if (noteEl) noteEl.textContent = state.usim === 'none' ? cfg.usimNone : cfg.usimHave;
      if (warnEl) warnEl.textContent = c.warn;

      var text = cfg.summary(state, c);
      if (smsBtn) smsBtn.setAttribute('href', smsHref(text));
    }

    for (var k = 0; k < chips.length; k++) {
      chips[k].addEventListener('click', function () {
        var g = this.getAttribute('data-lr-group');
        var v = this.getAttribute('data-lr-value');
        if (!g || !v) return;
        state[g] = v;
        update();
      });
    }

    if (kakaoBtn) {
      kakaoBtn.addEventListener('click', function () {
        var c = current();
        if (!c.ready) return;
        var text = cfg.summary(state, c);
        copyText(text, function (ok) {
          if (status) status.textContent = ok ? cfg.copied : cfg.copyFail;
        });
      });
    }

    if (smsBtn) {
      smsBtn.addEventListener('click', function () {
        var c = current();
        if (!c.ready) return;
        /* 클릭 시점의 결과로 href 를 다시 맞춤 (다른 스크립트가 sms: 링크를 바꿨더라도 결과 본문 유지) */
        smsBtn.setAttribute('href', smsHref(cfg.summary(state, c)));
      });
    }

    update();
  }

  function initReviews() {
    var wrap = document.querySelector('[data-lr-reviews]');
    if (!wrap) return;
    var empty = wrap.querySelector('[data-lr-empty]');
    var src = wrap.getAttribute('data-src') || './reviews.json';

    /* 오픈 기념 첫 후기 10% 안내 — 한국 시간 2026-12-31 23:59:59까지만 노출.
       2027-01-01 00:00 (KST)부터는 10% 문구 없이 일반 후기 안내로 자동 전환 (bp-finder.js 의 연말 D-day 와 같은 KST 날짜 계산). */
    var EV_END = '2026-12-31';
    var nowKst = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
    var evOn = nowKst <= EV_END;
    var evNodes = wrap.querySelectorAll('[data-lr-event]');
    var offNodes = wrap.querySelectorAll('[data-lr-event-off]');
    for (var e = 0; e < evNodes.length; e++) evNodes[e].hidden = !evOn;
    for (var o = 0; o < offNodes.length; o++) offNodes[o].hidden = evOn;

    function showEmpty() {
      var g = wrap.querySelector('.lr-review-grid');
      if (g && g.parentNode) g.parentNode.removeChild(g);
      if (empty) empty.hidden = false;
    }

    function el(tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = String(text);
      return n;
    }

    function render(list) {
      var items = [];
      if (Array.isArray(list)) {
        for (var i = 0; i < list.length; i++) {
          var r = list[i];
          if (!r || typeof r !== 'object') continue;
          var isInq = r.type === 'inquiry';
          var body = isInq
            ? (typeof r.quote === 'string' ? r.quote.trim() : (typeof r.text === 'string' ? r.text.trim() : ''))
            : (typeof r.text === 'string' ? r.text.trim() : '');
          if (!body) continue;
          items.push({ r: r, isInq: isInq, body: body });
        }
      }
      if (!items.length) { showEmpty(); return; }

      var old = wrap.querySelector('.lr-review-grid');
      if (old && old.parentNode) old.parentNode.removeChild(old);

      var hasReview = false;
      for (var h = 0; h < items.length; h++) { if (!items[h].isInq) hasReview = true; }
      /* 실제 '개통 후기'가 아직 없고 상담 사례만 있으면 첫 후기 안내(오픈 첫 후기 10% 문구 포함)는 그대로 함께 보여줌 */
      if (empty) empty.hidden = hasReview;

      var rbrand = wrap.getAttribute('data-lr-brand') || '';
      var inqLabel = rbrand === 'hellousim' ? '실제 상담 사례 · 개통 전 문의 · Actual inquiry' : '실제 상담 사례 · 개통 전 문의';

      var grid = document.createElement('div');
      grid.className = 'lr-review-grid';

      for (var j = 0; j < items.length; j++) {
        var rr = items[j].r;
        var q = items[j].isInq;
        var card = document.createElement('article');
        card.className = 'lr-review-card' + (q ? ' lr-review-inquiry' : '');

        var top = document.createElement('div');
        top.className = 'lr-review-top';
        if (q) top.appendChild(el('span', 'lr-review-type', inqLabel));
        if (rr.date) top.appendChild(el('span', 'lr-review-date', rr.date));
        if (rr.plan) top.appendChild(el('span', 'lr-review-plan', rr.plan));
        if (top.childNodes.length) card.appendChild(top);

        if (rr.author || rr.name) card.appendChild(el('p', 'lr-review-name', rr.author || rr.name));
        if (rr.situation) card.appendChild(el('p', 'lr-review-situation', rr.situation));

        card.appendChild(el(q ? 'blockquote' : 'p', 'lr-review-text', items[j].body));
        if (q && rr.quoteEn) card.appendChild(el('p', 'lr-review-quote-en', rr.quoteEn));

        if (rr.benefitNote) {
          if (q) card.appendChild(el('p', 'lr-review-source', rr.benefitNote));
          else card.appendChild(el('span', 'lr-review-benefit', rr.benefitNote));
        }

        grid.appendChild(card);
      }

      /* 상담 사례만 있으면 첫 후기 안내 카드 위에 그리드를, 실제 후기가 있으면 wrap 끝에 붙임 */
      if (empty && empty.hidden === false) wrap.insertBefore(grid, empty);
      else wrap.appendChild(grid);
    }

    if (typeof window.fetch !== 'function') { showEmpty(); return; }
    window.fetch(src, { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) { render(data); })
      .catch(function () { showEmpty(); });
  }

  function init() {
    var roots = document.querySelectorAll('[data-lr-widget]');
    for (var i = 0; i < roots.length; i++) initWidget(roots[i]);
    initReviews();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.LeadReviews = { PLANS: PLANS, USIM_WON: USIM_WON, TEXT: TEXT };
})();
