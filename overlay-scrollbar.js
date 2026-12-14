/*!
 * overlay-scrollbar.js — 整页悬浮滚动条（2026-12-14 用户参考图）
 * 半透明的胶囊轨道浮在页面内容上（不占一条滚动槽），中间一根细长的亮色滑块。
 * 只在桌面（精确指针）启用；脚本没跑或在手机上时，用浏览器自带滚动条。
 * 支持：拖动滑块、点轨道跳转、滚轮/键盘照常（滚动本身仍是浏览器原生的）。
 */
(function () {
  'use strict';
  if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var root = document.documentElement;
  root.classList.add('has-overlay-scrollbar');

  var bar = document.createElement('div');
  bar.className = 'overlay-scrollbar';
  bar.setAttribute('aria-hidden', 'true');
  bar.dataset.style = 'rule';   // 'rule' = 细线 + 方块滑块（报纸分栏线）；删掉这行 = 直角玻璃条
  var thumb = document.createElement('div');
  thumb.className = 'overlay-scrollbar__thumb';
  bar.appendChild(thumb);
  document.body.appendChild(bar);

  var MIN = 40, MAX = 72, idleTimer = 0, dragging = false, startY = 0, startScroll = 0, raf = 0;

  function metrics() {
    var view = window.innerHeight, full = root.scrollHeight, track = bar.clientHeight;
    var th = Math.min(MAX, Math.max(MIN, Math.round(track * view / full)));   // 滑块短一点（参考图），40–72px
    return { view: view, max: full - view, track: track, th: th, room: track - th };
  }
  function update() {
    raf = 0;
    var m = metrics();
    bar.classList.toggle('is-hidden', m.max <= 1);
    if (m.max <= 1) return;
    var y = m.room * (window.scrollY / m.max);
    thumb.style.height = m.th + 'px';
    thumb.style.transform = 'translateY(' + Math.round(y) + 'px)';
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(update); wake(); }
  function wake() {
    bar.classList.add('is-active');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () { if (!dragging) bar.classList.remove('is-active'); }, 1200);
  }

  thumb.addEventListener('pointerdown', function (e) {
    dragging = true; startY = e.clientY; startScroll = window.scrollY;
    thumb.setPointerCapture(e.pointerId); bar.classList.add('is-dragging'); e.preventDefault();
  });
  thumb.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var m = metrics();
    window.scrollTo({ top: startScroll + (e.clientY - startY) * (m.max / Math.max(1, m.room)), behavior: 'instant' });
  });
  function endDrag() { dragging = false; bar.classList.remove('is-dragging'); wake(); }
  thumb.addEventListener('pointerup', endDrag);
  thumb.addEventListener('pointercancel', endDrag);
  bar.addEventListener('pointerdown', function (e) {
    if (e.target !== bar) return;
    var m = metrics(), r = bar.getBoundingClientRect();
    var p = (e.clientY - r.top - m.th / 2) / Math.max(1, m.room);
    window.scrollTo({ top: Math.max(0, Math.min(1, p)) * m.max, behavior: 'smooth' });
  });

  // 明暗跟导航栏走：深色导航显示时用深色玻璃
  var navDark = document.getElementById('nav-dark');
  function syncTheme() { bar.dataset.theme = navDark && !navDark.classList.contains('hidden') ? 'dark' : 'light'; }
  if (navDark) new MutationObserver(syncTheme).observe(navDark, { attributes: true, attributeFilter: ['class'] });
  syncTheme();

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  if (window.ResizeObserver) new ResizeObserver(schedule).observe(document.body);
  update();
})();
