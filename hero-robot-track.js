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
    // 右下角 Built with Spline 标志（免费版必须保留）：量出它在首屏里的位置，写成 --badge-x/y/w/h，
    // CSS 用它在纸纹、叠色、水波小字这几层上挖一个同形状的洞，标志就不会被叠脏（用户 2026-12-14）。
    var badgeKey = '';
    function syncBadge() {
        var L = viewer.shadowRoot && viewer.shadowRoot.querySelector('#logo');
        var r = L && L.getBoundingClientRect(), x = 0, y = 0, w = 0, h = 0;
        if (r && r.width && getComputedStyle(L).display !== 'none') {
            var hr = home.getBoundingClientRect();
            x = Math.round(r.left - hr.left); y = Math.round(r.top - hr.top);
            w = Math.round(r.width); h = Math.round(r.height);
        }
        var key = x + ',' + y + ',' + w + ',' + h;
        if (key === badgeKey) return;
        badgeKey = key;
        home.style.setProperty('--badge-x', x + 'px'); home.style.setProperty('--badge-y', y + 'px');
        home.style.setProperty('--badge-w', w + 'px'); home.style.setProperty('--badge-h', h + 'px');
    }
    function publish() {
        syncBadge();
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
    function computeScale() {
        var w = window.innerWidth, h = home.clientHeight || window.innerHeight;
        if (!home.classList.contains('hero-v2')) return window.matchMedia('(max-width: 767px)').matches ? 0.75 : 1;
        if (window.matchMedia(STACKED).matches) return Math.round(0.54 * Math.min(w, h * 0.6) / 390 * 1000) / 1000;
        // 版面宽 = min(1920, 1.95 倍屏宽)，再受屏高限制（扣掉 80px 给导航和日期行；和 index.html 里 .hero-cover__box 的 width 一致）。
        // 窗口变窄时先裁掉两侧（版面不缩），屏宽不到 1920/1.95 ≈ 985px 或屏幕太矮时才整体缩小；机器人和文字始终同比例（用户 2026-12-14）。
        // 横竖屏用同一条公式，所以窗口从竖拉到横时机器人不会突然变小。
        return Math.round(Math.min(1, Math.min(w * 1.95, (h - 80) * 2392 / 1209) / 1920) * 1000) / 1000;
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
            watchPointer();
            if (!onScreen && viewer._spline && viewer._spline.stop) viewer._spline.stop();
        }
        if (home.classList.contains('hero-v2') && home.getBoundingClientRect().bottom > 0) {
            keepForward();
            var p = cam.position, s = scale();
            var dx = Math.round((p.x - CX) * KX * s * 10) / 10;
            var dy = Math.round((p.y - CY) * KY * s * 10) / 10;
            var changed = dx !== lastX || dy !== lastY;
            if (dx !== lastX) { home.style.setProperty('--robot-dx', dx + 'px'); lastX = dx; }
            if (dy !== lastY) { home.style.setProperty('--robot-dy', dy + 'px'); lastY = dy; }
            if (changed || !window.heroRobot || ++idle > 30) { publish(); idle = 0; }
        }
        if (onScreen) requestAnimationFrame(tick); else ticking = false;
    }

    // 回正保险（用户 2026-12-26 反馈：鼠标移到任务栏后机器人不看前方）。Spline 只在画布收到 pointerleave 的那一下回正，
    // 漏掉一次就会一直歪着。这里不赌事件，直接看结果：该看前方时（鼠标离开 / 贴着页面边缘 / 失焦 / 3 秒没动），
    // 每帧检查相机和玻璃球是否已回正，没有就补发 pointerleave，直到回正。
    // 鼠标再动时补发 pointerenter，否则玻璃球会停在「已离开」状态，不再跟随。
    var REST_AFTER = 3000, RETRY = 700;
    var REST_CAM = { x: -21, y: 36 };   // 正面时的相机位置（2026-12-26 实测，玻璃球旋转为 0）
    var canvas = null, ball = null, restAt = Infinity, pushedAt = 0, resting = false, lastPoint = '';
    function send(type, e) {
        canvas.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', clientX: e ? e.clientX : 0, clientY: e ? e.clientY : 0 }));
    }
    function facingForward() {
        return Math.abs(cam.position.x - REST_CAM.x) < 12 && Math.abs(cam.position.y - REST_CAM.y) < 12 &&
            (!ball || Math.abs(ball.rotation.x) + Math.abs(ball.rotation.y) < .04);
    }
    function lookForward() { restAt = Math.min(restAt, performance.now()); }
    function keepForward() {
        var now = performance.now();
        if (!canvas || now < restAt || now - pushedAt < RETRY || facingForward()) return;
        pushedAt = now;
        resting = true;
        send('pointerleave');
    }
    function watchPointer() {
        canvas = viewer.shadowRoot && viewer.shadowRoot.querySelector('canvas');
        if (!canvas) return;
        ball = viewer._spline.getAllObjects().filter(function (o) { return o.name === 'Glass Ball'; })[0] || null;
        canvas.addEventListener('pointerenter', function (e) { if (e.isTrusted) resting = false; });
        // 先给 Spline 自己回正的时间（约 1 秒），没回正再补
        canvas.addEventListener('pointerleave', function (e) { if (e.isTrusted) { pushedAt = performance.now(); lookForward(); } });
        // capture：赶在 Spline 自己的 pointermove 之前恢复跟随
        canvas.addEventListener('pointermove', function (e) {
            if (e.pointerType === 'touch') return;
            var point = e.clientX + ',' + e.clientY;
            if (point === lastPoint) return;   // 位置没变的不算动
            lastPoint = point;
            if (e.clientX <= 0 || e.clientY <= 0 || e.clientX >= window.innerWidth - 1 || e.clientY >= window.innerHeight - 1) { lookForward(); return; }
            restAt = performance.now() + REST_AFTER;
            if (resting) { resting = false; send('pointerenter', e); }
        }, true);
        document.documentElement.addEventListener('mouseleave', lookForward);
        window.addEventListener('blur', lookForward);
    }

    // 首屏滚出视口（或切到作品集页）后暂停 Spline 渲染和本循环，回来再继续：
    // 否则 3D 机器人在看不见的时候也一直占着显卡，页面越往下越卡（用户 2026-12-14 反馈滚到底部会卡）。
    var onScreen = true, ticking = true;
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
            onScreen = entries[entries.length - 1].isIntersecting;
            var app = viewer._spline;
            if (app && app.stop && app.play && cam) { if (onScreen) app.play(); else app.stop(); }
            if (onScreen && !ticking) { ticking = true; requestAnimationFrame(tick); }
        }, { rootMargin: '100px 0px' }).observe(home);
    }
    applyScale();
    publish();
    window.addEventListener('resize', function () { applyScale(); publish(); }, { passive: true });
    requestAnimationFrame(tick);
})();
