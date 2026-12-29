/*!
 * overlay-scrollbar.js — 悬浮滚动条（2026-12-14 用户参考图）
 * 1px 细线轨道 + 3px 直角滑块。整页一条竖的；带 .custom-scrollbar 的横向滚动区块各一条横的（2026-12-29），同一套代码和样式。
 * 只在桌面（精确指针）启用；脚本没跑或在手机上时，用浏览器自带滚动条。
 * 支持：拖动滑块、点轨道跳转、滚轮/键盘照常（滚动本身仍是浏览器原生的）。
 */
(function () {
  'use strict';
  if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var root = document.documentElement;
  root.classList.add('has-overlay-scrollbar');

  var MIN = 40, MAX = 72;   // 滑块短一点（参考图），40–72px

  // axis: 'y' = 整页竖条，'x' = 区块横条；host: 放滚动条的元素；scroller: 被滚动的元素
  function createBar(axis, host, scroller) {
    var x = axis === 'x';
    var bar = document.createElement('div');
    bar.className = 'overlay-scrollbar';
    bar.setAttribute('aria-hidden', 'true');
    bar.dataset.style = 'rule';   // 'rule' = 细线 + 方块滑块（报纸分栏线）；删掉这行 = 直角玻璃条
    bar.dataset.axis = axis;
    var thumb = document.createElement('div');
    thumb.className = 'overlay-scrollbar__thumb';
    bar.appendChild(thumb);
    host.appendChild(bar);

    var idleTimer = 0, dragging = false, startPos = 0, startScroll = 0, raf = 0;

    function pointer(e) { return x ? e.clientX : e.clientY; }
    function position() { return x ? scroller.scrollLeft : window.scrollY; }
    function scrollTo(value, behavior) {
      scroller.scrollTo(x ? { left: value, behavior: behavior } : { top: value, behavior: behavior });
    }
    function metrics() {
      var view = x ? scroller.clientWidth : window.innerHeight;
      var full = x ? scroller.scrollWidth : scroller.scrollHeight;
      var track = x ? bar.clientWidth : bar.clientHeight;
      var th = Math.min(MAX, Math.max(MIN, Math.round(track * view / full)));
      return { max: full - view, th: th, room: track - th };
    }
    function update() {
      raf = 0;
      var m = metrics();
      bar.classList.toggle('is-hidden', m.max <= 1);
      if (m.max <= 1) return;
      m = metrics();   // 刚从隐藏变为显示时，轨道长度要重新量
      var offset = Math.round(m.room * (position() / m.max));
      thumb.style[x ? 'width' : 'height'] = m.th + 'px';
      thumb.style.transform = (x ? 'translateX(' : 'translateY(') + offset + 'px)';
    }
    function schedule() { if (!raf) raf = requestAnimationFrame(update); wake(); }
    function wake() {
      bar.classList.add('is-active');
      clearTimeout(idleTimer);
      idleTimer = setTimeout(function () { if (!dragging) bar.classList.remove('is-active'); }, 1200);
    }

    thumb.addEventListener('pointerdown', function (e) {
      dragging = true; startPos = pointer(e); startScroll = position();
      thumb.setPointerCapture(e.pointerId); bar.classList.add('is-dragging'); e.preventDefault();
    });
    thumb.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var m = metrics();
      scrollTo(startScroll + (pointer(e) - startPos) * (m.max / Math.max(1, m.room)), 'instant');
    });
    function endDrag() { dragging = false; bar.classList.remove('is-dragging'); wake(); }
    thumb.addEventListener('pointerup', endDrag);
    thumb.addEventListener('pointercancel', endDrag);
    bar.addEventListener('pointerdown', function (e) {
      if (e.target !== bar) return;
      var m = metrics(), r = bar.getBoundingClientRect();
      var p = (pointer(e) - (x ? r.left : r.top) - m.th / 2) / Math.max(1, m.room);
      scrollTo(Math.max(0, Math.min(1, p)) * m.max, 'smooth');
    });

    (x ? scroller : window).addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    if (window.ResizeObserver) {
      var observer = new ResizeObserver(schedule);
      observer.observe(x ? scroller : document.body);
      if (x) Array.prototype.forEach.call(scroller.children, function (child) { observer.observe(child); });   // 图片懒加载后才有宽度
    }
    update();
    return bar;
  }

  var pageBar = createBar('y', document.body, root);

  // 明暗跟导航栏走：深色导航显示时用深色玻璃
  var navDark = document.getElementById('nav-dark');
  function syncTheme() { pageBar.dataset.theme = navDark && !navDark.classList.contains('hidden') ? 'dark' : 'light'; }
  if (navDark) new MutationObserver(syncTheme).observe(navDark, { attributes: true, attributeFilter: ['class'] });
  syncTheme();

  // 横向滚动区块：外面包一层，滚动条放在图的下方，不跟着内容滚走。这些区块都在深色作品区里
  document.querySelectorAll('.custom-scrollbar').forEach(function (scroller) {
    var host = document.createElement('div');
    host.className = 'overlay-scrollbar-host';
    scroller.parentNode.insertBefore(host, scroller);
    host.appendChild(scroller);
    createBar('x', host, scroller).dataset.theme = 'dark';
  });
})();
