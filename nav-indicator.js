// 导航选中色块：一块实心紫，在标签之间滑动（nav-light / nav-dark 各有一块，位置始终同步，
// 所以滑到一半导航从浅色换成深色也不会跳）。
// 谁是当前标签由 index.html 的 syncNavigationTheme 决定（aria-current），这里只负责把色块移过去。
// 这个文件没加载成功时，index.html 的 CSS 会直接给当前标签上底色，不影响使用。
(function () {
    var DURATION = 380;
    var headers = ['nav-light', 'nav-dark'].map(function (id) { return document.getElementById(id); }).filter(Boolean);
    if (!headers.length) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var navs = headers.map(function (header) { return header.querySelector('nav'); });
    var blocks = navs.map(function (nav) {
        var block = document.createElement('span');
        block.className = 'nav-indicator';
        block.setAttribute('aria-hidden', 'true');
        nav.prepend(block);
        return block;
    });
    var now = null, from = null, to = null, startedAt = 0, frame = 0;

    // 只有正在显示的那套导航能量到尺寸
    function measure() {
        for (var i = 0; i < navs.length; i++) {
            var link = navs[i].querySelector('a[aria-current]');
            if (!link || !link.getClientRects().length) continue;
            var a = link.getBoundingClientRect(), n = navs[i].getBoundingClientRect();
            return { x: a.left - n.left + navs[i].scrollLeft, y: a.top - n.top, w: a.width, h: a.height, nav: navs[i] };
        }
        return null;
    }
    function draw() {
        blocks.forEach(function (block) {
            block.style.transform = 'translate(' + now.x + 'px,' + now.y + 'px)';
            block.style.width = now.w + 'px';
            block.style.height = now.h + 'px';
        });
    }
    function mix(t) {
        return { x: from.x + (to.x - from.x) * t, y: to.y, w: from.w + (to.w - from.w) * t, h: to.h };
    }
    function step(time) {
        var t = Math.min(1, Math.max(0, (time - startedAt) / DURATION));
        now = mix(1 - Math.pow(1 - t, 4));   // 起步快、收尾慢，不回弹
        draw();
        frame = t < 1 ? requestAnimationFrame(step) : 0;
    }
    function move(animate) {
        var next = measure();
        if (!next) return;
        if (to && Math.abs(next.x - to.x) < .5 && Math.abs(next.w - to.w) < .5 && Math.abs(next.y - to.y) < .5 && Math.abs(next.h - to.h) < .5) return;
        to = next;
        cancelAnimationFrame(frame);
        frame = 0;
        if (!now || !animate || reduce.matches) {
            now = { x: to.x, y: to.y, w: to.w, h: to.h };
            draw();
        } else {
            from = now;
            startedAt = performance.now();
            frame = requestAnimationFrame(step);
        }
        // 手机上标签放不下时，把当前标签滚进可见范围
        if (next.nav.scrollWidth > next.nav.clientWidth + 1) {
            next.nav.scrollTo({ left: to.x - (next.nav.clientWidth - to.w) / 2, behavior: animate && !reduce.matches ? 'smooth' : 'auto' });
        }
    }
    window.moveNavIndicator = function () { move(true); };
    move(false);
    headers.forEach(function (header) { header.classList.add('has-indicator'); });
    // 字体加载、窗口变化、岗位版本改文字：直接对齐，不播动画
    if ('ResizeObserver' in window) {
        var observer = new ResizeObserver(function () { if (!frame) move(false); });
        navs.forEach(function (nav) {
            nav.querySelectorAll('a[data-page]:not([data-target])').forEach(function (link) { observer.observe(link); });
        });
    }
    window.addEventListener('resize', function () { move(false); });
})();
