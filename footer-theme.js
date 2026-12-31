/*!
 * footer-theme.js — 返回顶部按钮和滚动条压在黑色页尾上时，换成深色那一套（2026-12-31）
 * 首页前面是浅色、页尾是黑色，不换的话按钮会变成一个灰蒙蒙的圆。样式见 index.html 的 html[data-footer]。
 */
(function () {
  'use strict';
  var footer = document.getElementById('contact');
  if (!footer || !('IntersectionObserver' in window)) return;
  // 页尾往上滚过按钮中间（离底边约 60px）时才换
  new IntersectionObserver(function (entries) {
    document.documentElement.toggleAttribute('data-footer', entries[entries.length - 1].isIntersecting);
  }, { rootMargin: '0px 0px -60px 0px' }).observe(footer);
})();
