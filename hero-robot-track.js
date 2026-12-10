/* 首页机器人动态遮罩：让标题挖空、机器人外发光跟着 3D 机器人走。
   机器人跟随鼠标时，其实是 Spline 里的正交相机在绕着它转，所以屏幕上的位移和相机位置成正比。
   2026-12-10 在 1920×1080 下实测：相机 x 每 +100 → 机器人往左 6.5px；相机 y 每 +100 → 往下 7.2px。
   每帧读相机位置，写成 --robot-dx / --robot-dy（px）。读不到 Spline 时保持 0，不影响页面。 */
(function () {
    var home = document.getElementById('home');
    var viewer = document.getElementById('heroSpline');
    if (!home || !viewer) return;
    var KX = -0.065, KY = 0.072;      // px / 相机单位（桌面尺寸下）
    var CX = 8.4, CY = 19.5;          // 鼠标在正中时的相机位置
    var cam = null, lastX = null, lastY = null, tries = 0, idle = 0;
    // 测量点：用 CSS 算出机器人圆心（--robot-x / --robot-y）和挖空半径，交给水波小字做同一个圆的让位
    var probe = document.createElement('div');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:absolute;left:var(--robot-x);top:var(--robot-y);width:var(--robot-hole);height:var(--robot-feather);pointer-events:none;visibility:hidden';
    home.appendChild(probe);
    function publish() {
        var o = { x: probe.offsetLeft, y: probe.offsetTop, r: probe.offsetWidth, f: probe.offsetHeight };
        var p = window.heroRobot;
        if (p && p.x === o.x && p.y === o.y && p.r === o.r && p.f === o.f) return;
        window.heroRobot = o;
        if (window.textRipple && window.textRipple.redraw) window.textRipple.redraw();
    }

    function findCamera() {
        var app = viewer._spline;
        if (!app || !app.getAllObjects) return null;
        var objs = app.getAllObjects();
        for (var i = 0; i < objs.length; i++) {
            if (objs[i].type === 'OrthographicCamera' || objs[i].name === 'Camera') return objs[i];
        }
        return null;
    }
    function scale() { return window.matchMedia('(max-width: 767px)').matches ? 0.75 : 1; }

    function tick() {
        if (!cam) {
            cam = findCamera();
            if (!cam) { if (++tries < 1800) requestAnimationFrame(tick); return; }
        }
        if (home.classList.contains('hero-v2') && home.getBoundingClientRect().bottom > 0) {
            var p = cam.position, s = scale();
            var dx = Math.round((p.x - CX) * KX * s * 10) / 10;
            var dy = Math.round((p.y - CY) * KY * s * 10) / 10;
            var changed = dx !== lastX || dy !== lastY;
            if (dx !== lastX) { home.style.setProperty('--robot-dx', dx + 'px'); lastX = dx; }
            if (dy !== lastY) { home.style.setProperty('--robot-dy', dy + 'px'); lastY = dy; }
            if (changed || !window.heroRobot || ++idle > 30) { publish(); idle = 0; }
        }
        requestAnimationFrame(tick);
    }
    publish();
    window.addEventListener('resize', publish, { passive: true });
    requestAnimationFrame(tick);
})();
