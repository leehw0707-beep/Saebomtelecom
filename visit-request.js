/* =========================================================
   방문개통 요청서 PNG 생성기 — 브라우저 안에서만 동작 (서버 전송·저장 없음)
   window.VR_CONFIG (브랜드별 설정) + window.VISIT_CENTERS (전국 75개 방문지점)
   ========================================================= */
(function () {
  "use strict";

  var CFG = window.VR_CONFIG;
  if (!CFG) return;
  /* 2027-01-01 유입 꼬리표 — /inflow-tag.js (window.InflowTag) 가 문자·미리보기·복사 본문 첫 줄에
     [브랜드 · 언어 · 페이지] 를 붙인다. 스크립트가 없으면 원문 그대로 통과. */
  function inflowTag(text) { return window.InflowTag ? window.InflowTag.apply(text) : text; }
  var CENTERS = window.VISIT_CENTERS || [];
  var FONT = '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "Noto Sans", sans-serif';
  var W = 1080;

  function $(id) { return document.getElementById(id); }
  function on(el, ev, fn) { if (el) el.addEventListener(ev, fn); }

  /* ---------- 텍스트 유틸 ---------- */
  function f(weight, size) { return weight + " " + size + "px " + FONT; }

  function norm(s) {
    return String(s == null ? "" : s).toLowerCase().replace(/[\s\.\-_·()\/]/g, "");
  }

  function digits(s) { return String(s == null ? "" : s).replace(/[^0-9]/g, ""); }

  function formatPhone(raw) {
    var d = digits(raw);
    if (d.length === 11) return d.slice(0, 3) + "-" + d.slice(3, 7) + "-" + d.slice(7);
    if (d.length === 10) return d.slice(0, 3) + "-" + d.slice(3, 6) + "-" + d.slice(6);
    return d || String(raw || "").trim();
  }

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function dateText(v) {
    if (!v) return "";
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    if (!m) return v;
    var dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    var wd = CFG.weekdays[dt.getDay()] || "";
    return m[1] + "-" + m[2] + "-" + m[3] + " (" + wd + ")";
  }

  function stampNow() {
    var n = new Date();
    return n.getFullYear() + "-" + pad2(n.getMonth() + 1) + "-" + pad2(n.getDate()) + " " + pad2(n.getHours()) + ":" + pad2(n.getMinutes());
  }

  /* 접수번호: PREFIX-YYYYMMDD-XXXX (혼동하기 쉬운 0/O/1/I 제외) */
  function makeReceipt() {
    var n = new Date();
    var dateStr = "" + n.getFullYear() + pad2(n.getMonth() + 1) + pad2(n.getDate());
    var chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    var s = "";
    try {
      var arr = new Uint32Array(4);
      (window.crypto || window.msCrypto).getRandomValues(arr);
      for (var i = 0; i < 4; i++) s += chars.charAt(arr[i] % chars.length);
    } catch (e) {
      for (var j = 0; j < 4; j++) s += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return (CFG.receiptPrefix || "SB") + "-" + dateStr + "-" + s;
  }

  function wrapLines(mctx, text, maxWidth, fontStr) {
    mctx.font = fontStr;
    var out = [];
    var paras = String(text == null ? "" : text).split("\n");
    for (var p = 0; p < paras.length; p++) {
      var para = paras[p];
      if (!para) { out.push(""); continue; }
      var tokens = para.match(/[A-Za-z0-9@._+\-%()\/·:,]+|\s+|[^\s]/g) || [];
      var line = "";
      for (var i = 0; i < tokens.length; i++) {
        var tk = tokens[i];
        if (mctx.measureText(line + tk).width <= maxWidth) { line += tk; continue; }
        if (line.replace(/\s+$/, "")) out.push(line.replace(/\s+$/, ""));
        line = tk.replace(/^\s+/, "");
        while (mctx.measureText(line).width > maxWidth && line.length > 1) {
          var n = line.length - 1;
          while (n > 1 && mctx.measureText(line.slice(0, n)).width > maxWidth) n--;
          out.push(line.slice(0, n));
          line = line.slice(n);
        }
      }
      if (line.replace(/\s+$/, "")) out.push(line.replace(/\s+$/, ""));
    }
    return out;
  }

  /* ---------- 카드 레이아웃 (측정 → 그리기용 명령 목록) ---------- */
  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function buildCard(mctx, d) {
    var C = CFG.colors;
    var K = CFG.card;
    var ops = [];
    var M = function (s, fs) { mctx.font = fs; return mctx.measureText(s).width; };

    function fill(x, y, w, h, c) { ops.push({ k: "fill", x: x, y: y, w: w, h: h, c: c }); }
    function grad(x, y, w, h, c1, c2) { ops.push({ k: "grad", x: x, y: y, w: w, h: h, c1: c1, c2: c2 }); }
    function rr(x, y, w, h, r, opt) { ops.push({ k: "rr", x: x, y: y, w: w, h: h, r: r, fill: opt && opt.fill, stroke: opt && opt.stroke, lw: opt && opt.lw }); }
    function line(x1, y1, x2, y2, c, lw) { ops.push({ k: "line", x1: x1, y1: y1, x2: x2, y2: y2, c: c, lw: lw || 2 }); }
    function circle(cx, cy, r, opt) { ops.push({ k: "circle", cx: cx, cy: cy, r: r, fill: opt && opt.fill, stroke: opt && opt.stroke, lw: opt && opt.lw }); }
    function text(x, y, s, fs, c, align, base) { ops.push({ k: "text", x: x, y: y, s: String(s == null ? "" : s), f: fs, c: c, align: align || "left", base: base || "alphabetic" }); }

    /* ---- 1. 상단 브랜드 밴드 ---- */
    var BAND = 170;
    grad(0, 0, W, BAND, C.top1, C.top2);

    // 브랜드 마크 (글자)
    rr(64, 49, 72, 72, 20, { fill: C.markBg });
    text(100, 86, CFG.mark, f(800, 36), C.markInk, "center", "middle");
    text(156, 88, CFG.brand, f(800, 46), "#ffffff", "left", "alphabetic");
    text(156, 129, CFG.slogan, f(500, 25), C.footSub, "left", "alphabetic");

    // 오른쪽 칩
    var chipF = f(600, 25);
    var chipW = M(K.chip, chipF) + 44;
    rr(W - 64 - chipW, 64, chipW, 54, 27, { fill: "rgba(255,255,255,0.16)" });
    text(W - 64 - chipW / 2, 92, K.chip, chipF, "#ffffff", "center", "middle");

    /* ---- 2. 제목 블록 ---- */
    text(64, BAND + 74, K.eyebrow, f(700, 25), C.accent, "left", "alphabetic");

    var titleBase = BAND + 162;
    var titleF = f(800, 66);
    var titleW = M(K.title, titleF);
    text(64, titleBase, K.title, titleF, C.ink, "left", "alphabetic");

    var pillF = f(700, 27);
    var pillW = M(K.pill, pillF) + 44;
    var pillX = 64 + titleW + 22;
    var pillBelow = (pillX + pillW > W - 48);
    var pillY = titleBase - 46;
    if (pillBelow) { pillX = 64; pillY = titleBase + 26; }
    rr(pillX, pillY, pillW, 52, 26, { fill: C.pillBg });
    text(pillX + pillW / 2, pillY + 27, K.pill, pillF, C.pillInk, "center", "middle");

    var subBase = pillBelow ? (titleBase + 26 + 52 + 46) : (titleBase + 52);
    var subF = f(500, 29);
    var subLines = wrapLines(mctx, K.sub, W - 128, subF);
    for (var s = 0; s < subLines.length; s++) text(64, subBase + s * 44, subLines[s], subF, C.body, "left", "alphabetic");
    var lastSubBase = subBase + (subLines.length - 1) * 44;

    var stampBase = lastSubBase + 54;
    text(64, stampBase, K.stampPrefix + " " + d.stamp + " · " + CFG.brand, f(500, 24), C.muted, "left", "alphabetic");

    var y = stampBase + 34;

    /* ---- 2-2. 접수번호 밴드 ---- */
    var cardX = 48, cardW = W - 96, cardPad = 34;
    var innerX = cardX + cardPad, innerW = cardW - cardPad * 2;
    if (d.receipt) {
      var rbH = 104;
      rr(cardX, y, cardW, rbH, 24, { fill: C.simBg, stroke: C.simLine, lw: 3 });
      text(innerX, y + 36, K.labels.receipt, f(700, 24), C.simInk, "left", "alphabetic");
      text(innerX, y + 86, d.receipt, f(800, 44), C.simInk, "left", "alphabetic");
      y += rbH + 22;
    }

    /* ---- 3. 입력 정보 카드 ---- */
    var labelW = K.labelWidth || 206, gap = 22, valW = innerW - labelW - gap;

    var rows = [
      [K.labels.name, d.name],
      [K.labels.phone, d.phone],
      [K.labels.customer, d.custLabel],
      [K.labels.center, d.centerLabel],
      [K.labels.when, d.when],
      [K.labels.net, d.net],
      [K.labels.type, d.type]
    ];
    if (d.usimLabel) rows.push([K.labels.usim, d.usimLabel]);
    if (d.memo) rows.push([K.labels.memo, d.memo]);

    var labelF = f(600, 25);
    var valF = f(700, 30);
    var laid = [];
    var cardH = cardPad * 2;
    for (var i = 0; i < rows.length; i++) {
      var lLines = wrapLines(mctx, rows[i][0], labelW, labelF);
      var vLines = wrapLines(mctx, rows[i][1], valW, valF);
      var rowH = Math.max(lLines.length * 34, vLines.length * 42, 42) + 24;
      laid.push({ l: lLines, v: vLines, h: rowH });
      cardH += rowH;
    }
    rr(cardX, y, cardW, cardH, 28, { fill: C.infoBg, stroke: C.line, lw: 2 });
    var ry = y + cardPad;
    for (var j = 0; j < laid.length; j++) {
      var r = laid[j];
      for (var a = 0; a < r.l.length; a++) text(innerX, ry + 22 + a * 34, r.l[a], labelF, C.muted, "left", "alphabetic");
      for (var b = 0; b < r.v.length; b++) text(innerX + labelW + gap, ry + 22 + b * 42, r.v[b], valF, C.ink, "left", "alphabetic");
      if (j < laid.length - 1) line(innerX, ry + r.h - 1, innerX + innerW, ry + r.h - 1, C.line, 2);
      ry += r.h;
    }
    y += cardH + 26;

    /* ---- 4. 예약 확정 전 안내 박스 ---- */
    var nPad = 32;
    var nIconX = cardX + nPad + 28;
    var nTextX = cardX + nPad + 74;
    var nTextW = cardW - nPad * 2 - 74;
    var nF = f(800, 30);
    var nSubF = f(500, 25);
    var nLines = wrapLines(mctx, K.notice, nTextW, nF);
    var nSubLines = wrapLines(mctx, K.noticeSub, nTextW, nSubF);
    var nH = nPad * 2 + Math.max(56, nLines.length * 44) + 8 + nSubLines.length * 37;
    rr(cardX, y, cardW, nH, 26, { fill: C.noticeBg, stroke: C.noticeLine, lw: 3 });
    circle(nIconX, y + nPad + 30, 26, { fill: C.noticeLine });
    text(nIconX, y + nPad + 31, "!", f(800, 34), C.noticeBg, "center", "middle");
    var ny = y + nPad + 32;
    for (var n1 = 0; n1 < nLines.length; n1++) text(nTextX, ny + n1 * 44, nLines[n1], nF, C.noticeInk, "left", "alphabetic");
    var ny2 = ny + Math.max(56, nLines.length * 44) + 8;
    for (var n2 = 0; n2 < nSubLines.length; n2++) text(nTextX, ny2 + n2 * 37, nSubLines[n2], nSubF, C.noticeInk2, "left", "alphabetic");
    y += nH + 26;

    /* ---- 4-2. 보유 유심 지참·별도 개통수수료 없음 안내 (앤텔레콤 안내 2026-12-18) ---- */
    var snPad = 28;
    var snF = f(800, 30);
    var snLines = wrapLines(mctx, K.simNote, cardW - snPad * 2 - 70, snF);
    var snH = snPad * 2 + snLines.length * 43;
    rr(cardX, y, cardW, snH, 24, { fill: C.simBg, stroke: C.simLine, lw: 3 });
    circle(cardX + snPad + 24, y + snPad + 22, 23, { fill: C.accent });
    text(cardX + snPad + 24, y + snPad + 23, "✓", f(800, 27), "#ffffff", "center", "middle");
    for (var s1 = 0; s1 < snLines.length; s1++) text(cardX + snPad + 64, y + snPad + 32 + s1 * 43, snLines[s1], snF, C.simInk, "left", "alphabetic");
    y += snH + 26;

    /* ---- 5. 준비물 체크리스트 ---- */
    var cPad = 34;
    var cX = cardX + cPad, cW = cardW - cPad * 2;
    var itemX = cX + 50;
    var itemW = cW - 50;
    var itTitleF = f(700, 28);
    var itDescF = f(500, 24);
    var items = [];
    var listH = 0;
    var titleLineH = 46;
    for (var c = 0; c < K.checklist.length; c++) {
      var tLines = wrapLines(mctx, K.checklist[c][0], itemW, itTitleF);
      var dLines = wrapLines(mctx, K.checklist[c][1], itemW, itDescF);
      var ih = tLines.length * 38 + dLines.length * 34 + 16;
      items.push({ t: tLines, dd: dLines, h: ih });
      listH += ih;
    }
    var listH2 = cPad * 2 + titleLineH + 14 + listH;
    rr(cardX, y, cardW, listH2, 28, { fill: C.listBg, stroke: C.line, lw: 2 });
    // 제목 + 왼쪽 액센트 바
    rr(cX, y + cPad + 2, 8, 34, 4, { fill: C.accent });
    text(cX + 22, y + cPad + 32, K.checklistTitle, f(800, 33), C.ink, "left", "alphabetic");
    var cy = y + cPad + titleLineH + 14;
    for (var ci = 0; ci < items.length; ci++) {
      var it = items[ci];
      rr(cX, cy + 4, 30, 30, 7, { fill: "#ffffff", stroke: C.accent, lw: 3 });
      for (var t1 = 0; t1 < it.t.length; t1++) text(itemX, cy + 29 + t1 * 38, it.t[t1], itTitleF, C.ink, "left", "alphabetic");
      var dy = cy + it.t.length * 38 + 2;
      for (var t2 = 0; t2 < it.dd.length; t2++) text(itemX, dy + 24 + t2 * 34, it.dd[t2], itDescF, C.muted, "left", "alphabetic");
      cy += it.h;
    }
    y += listH2 + 40;

    /* ---- 6. 하단 연락처 밴드 ---- */
    var footY = y;
    var FOOT = 204;
    grad(0, footY, W, FOOT, C.foot1, C.foot2);
    text(64, footY + 62, K.footKakao, f(700, 30), "#ffffff", "left", "alphabetic");
    text(64, footY + 116, K.footSms, f(800, 36), "#ffffff", "left", "alphabetic");
    text(64, footY + 162, K.footLine, f(500, 23), C.footSub, "left", "alphabetic");
    // 오른쪽 마크
    rr(W - 64 - 72, footY + 56, 72, 72, 20, { fill: "rgba(255,255,255,0.16)" });
    text(W - 64 - 36, footY + 56 + 37, CFG.mark, f(800, 34), "#ffffff", "center", "middle");

    var totalH = footY + FOOT;

    // 배경(본문 영역) 채우기 — 맨 첫 ops로 넣는다
    ops.unshift({ k: "fill", x: 0, y: 0, w: W, h: totalH, c: C.cardBg });

    return { ops: ops, height: totalH };
  }

  function replay(ctx, ops) {
    for (var i = 0; i < ops.length; i++) {
      var o = ops[i];
      if (o.k === "fill") { ctx.fillStyle = o.c; ctx.fillRect(o.x, o.y, o.w, o.h); }
      else if (o.k === "grad") {
        var g = ctx.createLinearGradient(o.x, o.y, o.x + o.w, o.y);
        g.addColorStop(0, o.c1); g.addColorStop(1, o.c2);
        ctx.fillStyle = g; ctx.fillRect(o.x, o.y, o.w, o.h);
      }
      else if (o.k === "rr") {
        roundRectPath(ctx, o.x, o.y, o.w, o.h, o.r);
        if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
        if (o.stroke) { ctx.lineWidth = o.lw || 2; ctx.strokeStyle = o.stroke; ctx.stroke(); }
      }
      else if (o.k === "circle") {
        ctx.beginPath(); ctx.arc(o.cx, o.cy, o.r, 0, Math.PI * 2);
        if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
        if (o.stroke) { ctx.lineWidth = o.lw || 2; ctx.strokeStyle = o.stroke; ctx.stroke(); }
      }
      else if (o.k === "line") {
        ctx.beginPath(); ctx.moveTo(o.x1, o.y1); ctx.lineTo(o.x2, o.y2);
        ctx.lineWidth = o.lw || 2; ctx.strokeStyle = o.c; ctx.stroke();
      }
      else if (o.k === "text") {
        ctx.font = o.f; ctx.fillStyle = o.c; ctx.textAlign = o.align; ctx.textBaseline = o.base;
        ctx.fillText(o.s, o.x, o.y);
      }
    }
  }

  /* ---------- 상태 ---------- */
  var state = { blob: null, url: "", filename: "", data: null, summary: "", fontsDone: false, lastCanvas: null };
  var toastTimer = null;

  /* ---------- DOM 참조 ---------- */
  var form = $("vrForm");
  var nameEl = $("vrName");
  var phoneEl = $("vrPhone");
  var centerSel = $("vrCenter");
  var centerDirect = $("vrCenterDirect");
  var centerDirectWrap = $("vrCenterDirectWrap");
  var dateEl = $("vrDate");
  var timeEl = $("vrTime");
  var memoEl = $("vrMemo");
  var docBox = $("vrDocBox");
  var esimEl = $("vrEsim");
  var esimBox = $("vrEsimBox");
  var esimL = $("vrEsimL");
  var esimOwn = $("vrEsimOwn");
  var receiptLine = $("vrReceiptLine");
  var receiptNo = $("vrReceiptNo");
  var errEl = $("vrError");
  var resultWrap = $("vrResult");
  var placeholder = $("vrPlaceholder");
  var previewImg = $("vrPreviewImg");
  var kakaoEl = $("vrKakao");
  var smsEl = $("vrSms");
  var smsPreview = $("vrSmsPreview");
  var toastEl = $("vrToast");
  var shareBtn = $("vrShare");
  if (!form) return;

  /* ---------- 선택지 채우기 ---------- */
  function buildSelect() {
    if (!centerSel) return;
    var html = '<option value="">' + (CFG.selectPlaceholder || "지점을 선택해 주세요") + "</option>";
    var groups = CFG.groups || [];
    for (var gi = 0; gi < groups.length; gi++) {
      var g = groups[gi];
      var list = [];
      for (var i = 0; i < CENTERS.length; i++) if (CENTERS[i].group === g.key) list.push(CENTERS[i]);
      if (!list.length) continue;
      html += '<optgroup label="' + esc(g.label + " " + list.length) + '">';
      for (var j = 0; j < list.length; j++) {
        var c = list[j];
        var label = c.name + " · " + c.area + (c.en ? " · " + c.en : "");
        html += '<option value="' + esc(c.slug) + '">' + esc(label) + "</option>";
      }
      html += "</optgroup>";
    }
    html += '<option value="__direct__">' + esc(CFG.directLabel || "목록에 없는 지점 · 직접 입력") + "</option>";
    centerSel.innerHTML = html;
  }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function getParam(key) {
    try {
      if (window.URLSearchParams) return new URLSearchParams(window.location.search).get(key);
    } catch (e) {}
    var q = window.location.search.replace(/^\?/, "").split("&");
    for (var i = 0; i < q.length; i++) {
      var kv = q[i].split("=");
      if (decodeURIComponent(kv[0] || "") === key) return decodeURIComponent((kv[1] || "").replace(/\+/g, " "));
    }
    return null;
  }

  function findCenter(q) {
    var n = norm(q);
    if (!n) return null;
    var i, c;
    for (i = 0; i < CENTERS.length; i++) {
      c = CENTERS[i];
      if (norm(c.name) === n || norm(c.slug) === n || (c.en && norm(c.en) === n)) return c;
    }
    for (i = 0; i < CENTERS.length; i++) {
      c = CENTERS[i];
      if (norm(c.name).indexOf(n) !== -1 || (c.en && norm(c.en).indexOf(n) !== -1)) return c;
    }
    return null;
  }

  function syncCenterDirect() {
    if (!centerSel || !centerDirectWrap) return;
    var isDirect = centerSel.value === "__direct__";
    centerDirectWrap.hidden = !isDirect;
    if (centerDirect) centerDirect.required = false;
  }

  function prefillFromQuery() {
    var q = getParam("center");
    if (q) {
      var hit = findCenter(q);
      if (hit) {
        centerSel.value = hit.slug;
      } else {
        centerSel.value = "__direct__";
        if (centerDirect) centerDirect.value = q;
      }
      syncCenterDirect();
    }
    var cq = getParam("cust");
    if (cq) {
      var map = { adult: "adult", minor: "minor", foreign: "foreign", foreigner: "foreign", corp: "corp" };
      var cv = map[String(cq).toLowerCase()];
      if (cv) {
        var els = form.querySelectorAll('input[name="vrCust"]');
        for (var k = 0; k < els.length; k++) els[k].checked = (els[k].value === cv);
        syncCustDocs();
      }
    }
    if (getParam("esim") === "1" && esimEl) {
      esimEl.checked = true;
      syncEsim();
    }
  }

  /* ---------- 30분 단위 희망 시간 슬롯 ---------- */
  function buildTimeSlots() {
    if (!timeEl || timeEl.tagName !== "SELECT") return;
    var start = CFG.timeStart == null ? 9 : CFG.timeStart;
    var end = CFG.timeEnd == null ? 22 : CFG.timeEnd;
    var html = '<option value="">' + esc(CFG.timeTbd || "시간 협의") + "</option>";
    for (var m = start * 60; m <= end * 60; m += 30) {
      var hh = pad2(Math.floor(m / 60)), mm = pad2(m % 60);
      var label = hh + ":" + mm;
      html += '<option value="' + label + '">' + label + "</option>";
    }
    timeEl.innerHTML = html;
  }

  /* ---------- 고객 유형 · 필요 서류 안내 ---------- */
  function currentCust() {
    var els = form.querySelectorAll('input[name="vrCust"]');
    for (var i = 0; i < els.length; i++) if (els[i].checked) return els[i].value;
    return "adult";
  }

  function custLabelOf(v) {
    return (CFG.custLabels || {})[v] || v;
  }

  function syncCustDocs() {
    if (!docBox) return;
    var v = currentCust();
    var html = (CFG.custDocs || {})[v] || "";
    docBox.innerHTML = html;
    docBox.hidden = !html;
    docBox.setAttribute("data-cust", v);
  }

  /* ---------- eSIM 준비 상태 ---------- */
  function syncEsim() {
    var on = !!(esimEl && esimEl.checked);
    if (esimBox) esimBox.hidden = !on;
    if (on) {
      var nets = form.querySelectorAll('input[name="vrNet"]');
      for (var i = 0; i < nets.length; i++) nets[i].checked = (nets[i].value === "LG U+");
    } else {
      if (esimL) esimL.checked = false;
      if (esimOwn) esimOwn.checked = false;
    }
  }

  /* ---------- 값 읽기 ---------- */
  function currentCenter() {
    if (!centerSel) return null;
    if (centerSel.value === "__direct__") {
      var v = centerDirect ? centerDirect.value.trim() : "";
      return v ? { name: v, area: "", en: "", slug: "__direct__" } : null;
    }
    for (var i = 0; i < CENTERS.length; i++) if (CENTERS[i].slug === centerSel.value) return CENTERS[i];
    return null;
  }

  function centerLabelOf(c) {
    if (!c) return "";
    var s = c.name;
    if (c.en) s += " (" + c.en + ")";
    if (c.area) s += " · " + c.area;
    return s;
  }

  function showError(msg) {
    if (!errEl) return;
    if (!msg) { errEl.hidden = true; errEl.textContent = ""; return; }
    errEl.hidden = false;
    errEl.textContent = msg;
    try { errEl.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (e) {}
  }

  function collect() {
    var name = nameEl ? nameEl.value.trim() : "";
    var phoneRaw = phoneEl ? phoneEl.value.trim() : "";
    var phoneD = digits(phoneRaw);
    var c = currentCenter();
    var dateV = dateEl ? dateEl.value : "";
    var timeV = timeEl ? timeEl.value : "";
    var net = "KT";
    var nets = form.querySelectorAll('input[name="vrNet"]');
    for (var i = 0; i < nets.length; i++) if (nets[i].checked) net = nets[i].value;
    var type = "";
    var types = form.querySelectorAll('input[name="vrType"]');
    for (var j = 0; j < types.length; j++) if (types[j].checked) type = types[j].value;
    var memo = memoEl ? memoEl.value.trim() : "";
    var cust = currentCust();
    var esim = !!(esimEl && esimEl.checked);

    if (!name) { showError(CFG.errors.name); if (nameEl) nameEl.focus(); return null; }
    if (phoneD.length < 9 || phoneD.length > 11) { showError(CFG.errors.phone); if (phoneEl) phoneEl.focus(); return null; }
    if (!c) { showError(CFG.errors.center); if (centerSel) centerSel.focus(); return null; }
    if (!dateV) { showError(CFG.errors.date); if (dateEl) dateEl.focus(); return null; }
    if (esim) {
      if (cust !== "adult") { showError(CFG.errors.esimAdult); return null; }
      if (!(esimL && esimL.checked) || !(esimOwn && esimOwn.checked)) { showError(CFG.errors.esimCheck); return null; }
      net = "LG U+";
    }
    showError("");

    if (!state.receipt) state.receipt = makeReceipt();
    var when = dateText(dateV) + " " + (timeV || CFG.timeTbd);
    return {
      receipt: state.receipt,
      name: name,
      phone: formatPhone(phoneRaw),
      cust: cust,
      custLabel: custLabelOf(cust),
      usimLabel: esim ? (CFG.esimLabel || "eSIM") : "",
      centerLabel: centerLabelOf(c),
      centerName: c.name,
      when: when,
      net: net,
      type: type,
      memo: memo,
      stamp: stampNow()
    };
  }

  function buildSummary(d) {
    var L = CFG.smsLabels;
    var out = [CFG.smsHeader];
    out.push(L.receipt + ": " + d.receipt);
    out.push(L.center + ": " + d.centerLabel);
    out.push(L.name + ": " + d.name);
    out.push(L.phone + ": " + d.phone);
    out.push(L.customer + ": " + d.custLabel);
    out.push(L.when + ": " + d.when);
    out.push(L.net + ": " + d.net);
    out.push(L.type + ": " + d.type);
    if (d.usimLabel) out.push(L.usim + ": " + d.usimLabel);
    if (d.memo) out.push(L.memo + ": " + d.memo);
    if (CFG.simNoteSms) out.push(CFG.simNoteSms);
    if (CFG.smsFooter) out.push(CFG.smsFooter);
    return inflowTag(out.join("\n"));
  }

  function fileSafe(s) {
    return String(s).replace(/[\\\/:*?"<>|\s]+/g, "_").slice(0, 24) || "guest";
  }

  /* ---------- PNG 그리기 ---------- */
  function drawToBlob(d, cb) {
    var mCanvas = document.createElement("canvas");
    mCanvas.width = 8; mCanvas.height = 8;
    var mctx = mCanvas.getContext("2d");
    var built = buildCard(mctx, d);

    var canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = built.height;
    var ctx = canvas.getContext("2d");
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    replay(ctx, built.ops);

    state.lastCanvas = canvas;
    var fname = CFG.filePrefix + "_" + fileSafe(d.name) + "_" + String(d.receipt || "").replace(/[^A-Za-z0-9-]/g, "") + ".png";
    state.filename = fname;

    if (canvas.toBlob) {
      canvas.toBlob(function (blob) {
        if (!blob) { toDataUrlFallback(canvas, cb); return; }
        cb(blob);
      }, "image/png");
    } else {
      toDataUrlFallback(canvas, cb);
    }
  }

  function toDataUrlFallback(canvas, cb) {
    try {
      var dataUrl = canvas.toDataURL("image/png");
      var byteStr = atob(dataUrl.split(",")[1]);
      var arr = new Uint8Array(byteStr.length);
      for (var i = 0; i < byteStr.length; i++) arr[i] = byteStr.charCodeAt(i);
      cb(new Blob([arr], { type: "image/png" }));
    } catch (e) {
      cb(null);
    }
  }

  function paint(d) {
    drawToBlob(d, function (blob) {
      if (!blob) { showError(CFG.errors.render); return; }
      if (state.url && window.URL && URL.revokeObjectURL) { try { URL.revokeObjectURL(state.url); } catch (e) {} }
      state.blob = blob;
      state.url = URL.createObjectURL(blob);
      state.data = d;
      state.summary = buildSummary(d);

      if (previewImg) previewImg.src = state.url;
      if (placeholder) placeholder.hidden = true;
      if (resultWrap) resultWrap.hidden = false;
      if (receiptLine && receiptNo) {
        receiptNo.textContent = d.receipt || "";
        receiptLine.hidden = !d.receipt;
      }

      if (smsEl) smsEl.setAttribute("href", "sms:" + CFG.phoneRaw + "?body=" + encodeURIComponent(state.summary));
      if (smsPreview) smsPreview.textContent = state.summary;

      if (shareBtn) {
        var showShare = false;
        try {
          if (navigator.canShare && window.File) {
            var file = new File([blob], state.filename, { type: "image/png" });
            showShare = navigator.canShare({ files: [file] });
          }
        } catch (e) { showShare = false; }
        shareBtn.hidden = !showShare;
      }

      try { resultWrap.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (e) {}
    });
  }

  /* ---------- 클립보드 ---------- */
  function copyText(text, done) {
    var cb = done || function () {};
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.top = "-999px"; ta.style.left = "-999px"; ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus(); ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      cb(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        navigator.clipboard.writeText(text).then(function () { cb(true); }, fallback);
      } catch (e) { fallback(); }
    } else fallback();
  }

  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-show"); }, 3800);
  }

  /* ---------- 이벤트 ---------- */
  on(form, "submit", function (e) {
    e.preventDefault();
    var d = collect();
    if (!d) return;
    paint(d);
    if (document.fonts && document.fonts.ready && !state.fontsDone) {
      document.fonts.ready.then(function () {
        state.fontsDone = true;
        if (state.data) paint(state.data);
      });
    }
  });

  on(centerSel, "change", syncCenterDirect);

  Array.prototype.forEach.call(form.querySelectorAll('input[name="vrCust"]'), function (el) {
    on(el, "change", syncCustDocs);
  });

  on(esimEl, "change", syncEsim);
  Array.prototype.forEach.call(form.querySelectorAll('input[name="vrNet"]'), function (el) {
    on(el, "change", function () {
      if (el.value === "KT" && el.checked && esimEl && esimEl.checked) {
        esimEl.checked = false;
        syncEsim();
      }
    });
  });

  on(phoneEl, "blur", function () {
    var d = digits(phoneEl.value);
    if (d.length === 10 || d.length === 11) phoneEl.value = formatPhone(d);
  });

  on($("vrReset"), "click", function () {
    form.reset();
    if (centerSel) centerSel.value = "";
    if (centerDirect) centerDirect.value = "";
    syncCenterDirect();
    syncCustDocs();
    syncEsim();
    showError("");
    state.blob = null; state.data = null; state.summary = ""; state.receipt = null;
    if (resultWrap) resultWrap.hidden = true;
    if (placeholder) placeholder.hidden = false;
    if (previewImg) previewImg.removeAttribute("src");
    if (receiptLine) receiptLine.hidden = true;
    if (receiptNo) receiptNo.textContent = "";
    if (nameEl) nameEl.focus();
  });

  on($("vrDownload"), "click", function () {
    if (!state.blob) return;
    var a = document.createElement("a");
    a.href = state.url;
    a.download = state.filename || "visit-request.png";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast(CFG.toastDownload);
  });

  on($("vrCopy"), "click", function () {
    if (!state.summary) return;
    copyText(state.summary, function (ok) {
      toast(ok ? CFG.toastCopy : CFG.toastCopyFail);
    });
  });

  on(kakaoEl, "click", function () {
    if (!state.summary) return;
    copyText(state.summary, function (ok) {
      if (ok) toast(CFG.toastKakao);
    });
  });

  on(shareBtn, "click", function () {
    if (!state.blob || !navigator.share) return;
    try {
      var file = new File([state.blob], state.filename, { type: "image/png" });
      navigator.share({ files: [file], title: CFG.shareTitle, text: state.summary }).catch(function () {});
    } catch (e) {}
  });

  /* ---------- 초기화 ---------- */
  buildSelect();
  buildTimeSlots();
  syncCenterDirect();
  syncCustDocs();
  syncEsim();
  prefillFromQuery();
  if (dateEl) {
    try {
      var now = new Date();
      dateEl.min = now.getFullYear() + "-" + pad2(now.getMonth() + 1) + "-" + pad2(now.getDate());
    } catch (e) {}
  }
})();
