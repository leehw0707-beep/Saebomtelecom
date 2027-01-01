/* =========================================================
   새봄통신 P1 — /card (전자명함)
   명함 주소 복사 버튼 → 토스트 안내
   ========================================================= */
(function () {
  'use strict';
  var CARD_URL = 'https://saebomtelecom.pages.dev/card';
  var btn = document.querySelector('[data-copy-card]');
  if (!btn) return;

  function showToast(msg) {
    if (window.P0 && window.P0.showToast) { window.P0.showToast(msg); return; }
    var status = document.getElementById('shareStatus');
    if (!status) return;
    status.textContent = msg;
    status.classList.add('is-visible');
    setTimeout(function () { status.classList.remove('is-visible'); }, 2400);
  }

  function fallbackCopy(text) {
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) { resolve(); } else { reject(new Error('execCommand failed')); }
      } catch (err) { reject(err); }
    });
  }

  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return fallbackCopy(text); });
    }
    return fallbackCopy(text);
  }

  btn.addEventListener('click', function () {
    copy(CARD_URL).then(function () {
      showToast('명함 주소를 복사했어요.');
    }).catch(function () {
      showToast('복사에 실패했어요. 주소를 길게 눌러 복사해 주세요.');
    });
  });
})();
