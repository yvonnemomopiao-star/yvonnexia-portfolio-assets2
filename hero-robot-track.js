/* 首页机器人动态遮罩：让标题挖空、机器人外发光跟着 3D 机器人走。
   机器人跟随鼠标时，其实是 Spline 里的正交相机在绕着它转，所以屏幕上的位移和相机位置成正比。
   2026-12-10 在 1920×1080 下实测：相机 x 每 +100 → 机器人往左 6.5px；相机 y 每 +100 → 往下 7.2px。
   每帧读相机位置，写成 --robot-dx / --robot-dy（px）。读不到 Spline 时保持 0，不影响页面。
   2026-12-11 机器人缩放：Spline 里机器人是固定像素，标题却按版面宽度缩放，窄屏（iPad、小笔记本）上机器人会盖住标题。
   这里按版面宽度算出缩放 s，写成 --robot-s（挖空、外发光、投影都用它），并用 Spline 的 setZoom(s) 让机器人本身同比例缩放。 */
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
    // ⚠ 和 index.html 里竖屏版面的 @media 条件保持一致
    var STACKED = '(max-aspect-ratio: 3/5)';
    var curS = 1, appliedZoom = null;
    // Spline 场景默认相机缩放约 0.949（setZoom(1) 时外层球半径 187.5px，默认 178px，2026-12-11 实测），
    // 所以 setZoom(ZOOM_BASE × s) 才是「原样 × s」
    var ZOOM_BASE = 178 / 187.5;
    // 版面宽度 → 机器人缩放
    //   横屏版面：版面 = min(屏宽, 屏高 × 2392/1209)，1920 宽 = 1（更宽保持 1，用户在大屏上调好的样子不变）
    //   竖屏版面：版面 = min(屏宽, 0.6 × 屏高)，390 宽手机 = 0.54（2026-12-11 按用户参考图；原来 0.75）
    var DESKTOP_CURVE = 0.6;   // 1 = 和文字同比例缩放；越小，机器人在窄窗口下保留得越大
    function computeScale() {
        var w = window.innerWidth, h = home.clientHeight || window.innerHeight;
        if (!home.classList.contains('hero-v2')) return window.matchMedia('(max-width: 767px)').matches ? 0.75 : 1;
        if (window.matchMedia(STACKED).matches) return Math.round(0.54 * Math.min(w, h * 0.6) / 390 * 1000) / 1000;
        // 平板竖屏（宽高比 ≤ 1:1，但不是手机）：版面放大到 1.95 倍屏宽，和 index.html 里的 @media (max-aspect-ratio: 1/1) 一致
        var PORTRAIT_ZOOM = window.matchMedia('(max-aspect-ratio: 1/1)').matches ? 1.95 : 1;
        var lin = Math.min(1, Math.min(w * PORTRAIT_ZOOM, h * 2392 / 1209) / 1920);
        // 桌面窄窗口：文字按宽度线性缩小，机器人缩得慢一些（幂曲线），否则窗口一缩机器人就显得过小（用户 2026-12-14）。
        // 1920 及以上不变；平板竖屏保持线性，不动已调好的 iPad 构图。
        if (PORTRAIT_ZOOM === 1) lin = Math.pow(lin, DESKTOP_CURVE);
        return Math.round(lin * 1000) / 1000;
    }
    function applyScale() {
        curS = computeScale();
        home.style.setProperty('--robot-s', curS);
        // 只在场景加载好（找到相机）之后才设缩放，太早设会被场景加载覆盖
        var app = viewer._spline;
        if (cam && app && app.setZoom && appliedZoom !== curS) { app.setZoom(ZOOM_BASE * curS); appliedZoom = curS; }
    }
    function scale() { return curS; }

    function tick() {
        if (!cam) {
            cam = findCamera();
            if (!cam) { if (++tries < 1800) requestAnimationFrame(tick); return; }
            applyScale();   // Spline 刚加载好：把缩放同步给相机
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
    applyScale();
    publish();
    window.addEventListener('resize', function () { applyScale(); publish(); }, { passive: true });
    requestAnimationFrame(tick);
})();
