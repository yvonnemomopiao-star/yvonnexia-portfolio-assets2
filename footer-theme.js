/*!
 * footer-theme.js — 页尾颜色跟页面走（2026-12-31）
 * 作品集整页是黑的，页尾用浅薰衣草色；首页前面是浅色，页尾用黑色。样式在 index.html 的 #contact[data-tone]。
 * 返回顶部按钮和滚动条压在页尾上时，也换成能看清的那一套：html[data-footer]。
 */
(function () {
  'use strict';
  var root = document.documentElement;
  var footer = document.getElementById('contact');
  var portfolio = document.getElementById('view-portfolio');
  if (!footer || !portfolio) return;
  var inView = false;

  function sync() {
    var tone = portfolio.classList.contains('view-hidden') ? 'black' : 'lilac';
    footer.dataset.tone = tone;
    if (inView) root.dataset.footer = tone; else delete root.dataset.footer;
  }
  new MutationObserver(sync).observe(portfolio, { attributes: true, attributeFilter: ['class'] });
  if ('IntersectionObserver' in window) {
    // 页尾往上滚过按钮中间（离底边约 60px）时才换
    new IntersectionObserver(function (entries) {
      inView = entries[entries.length - 1].isIntersecting;
      sync();
    }, { rootMargin: '0px 0px -60px 0px' }).observe(footer);
  }
  sync();
})();
