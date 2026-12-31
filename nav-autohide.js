/*!
 * nav-autohide.js — 手机上导航往下滑收起、往上滑出现（用户 2026-12-31），电脑版一直固定。
 * 只负责切换 html[data-nav-hidden]，样子见 index.html；没加载成功时导航一直显示，不影响使用。
 */
(function () {
  'use strict';
  var phone = window.matchMedia('(max-width: 767px)');   // 和 index.html 里手机版的断点一致
  var root = document.documentElement;
  var HIDE = 10, SHOW = 24;   // 滑过这么多像素才切换，手指轻微抖动不会让导航闪
  var TOP = 57;               // 离页面顶部不到一条导航的高度时始终显示
  var turn = window.scrollY, jumping = false, queued = false;

  function set(hidden) { root.toggleAttribute('data-nav-hidden', hidden); }
  function update() {
    queued = false;
    // iOS 拉过头会回弹，限制在页面范围内，回弹不算往上滑
    var y = Math.min(Math.max(window.scrollY, 0), Math.max(0, root.scrollHeight - window.innerHeight));
    if (!phone.matches || y <= TOP) { set(false); turn = y; return; }
    if (jumping) { set(true); turn = y; return; }
    var hidden = root.hasAttribute('data-nav-hidden');
    // turn 是这一段滑动的起点：继续往同一个方向时跟着走，掉头后才开始累计
    if (hidden ? y > turn : y < turn) turn = y;
    if (!hidden && y - turn > HIDE) { set(true); turn = y; }
    else if (hidden && turn - y > SHOW) { set(false); turn = y; }
  }
  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }
  // 点导航跳转是页面自己在滚，不管往上还是往下都收起，板块从屏幕最顶上开始
  window.hideNavForJump = function () { jumping = true; };
  ['touchstart', 'wheel', 'keydown'].forEach(function (type) {
    window.addEventListener(type, function () { jumping = false; }, { passive: true });
  });
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  update();
})();
