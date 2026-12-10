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
    var cam = null, lastX = null, lastY = null, tries = 0;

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
            if (dx !== lastX) { home.style.setProperty('--robot-dx', dx + 'px'); lastX = dx; }
            if (dy !== lastY) { home.style.setProperty('--robot-dy', dy + 'px'); lastY = dy; }
        }
        requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
})();
