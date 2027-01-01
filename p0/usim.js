/* 새봄통신 P0 — /usim : 정적 FAQ 아코디언 한 번에 하나 열림 */
(function () {
  'use strict';
  var items = Array.prototype.slice.call(document.querySelectorAll('.sfaq-item'));
  items.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) items.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });
})();
