// 导航标签的紫色块：平时不显示；鼠标移到哪个标签就滑到哪个，离开导航就淡出。
// 手指点一下、键盘聚焦时也会亮。nav-light / nav-dark 各有一块，位置同步，导航换明暗时不会跳。
// 这个文件没加载成功时，index.html 的 CSS 会让标签自己变色，不影响使用。
(function () {
    var DURATION = 320, TAP = 500;
    var headers = ['nav-light', 'nav-dark'].map(function (id) { return document.getElementById(id); }).filter(Boolean);
    if (!headers.length) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var TABS = 'a[data-page]:not([data-target])';   // 下拉菜单里的作品链接带 data-target，不算标签
    var navs = headers.map(function (header) { return header.querySelector('nav'); });
    var blocks = navs.map(function (nav) {
        var block = document.createElement('span');
        block.className = 'nav-indicator';
        block.setAttribute('aria-hidden', 'true');
        nav.prepend(block);
        return block;
    });
    var hovered = null, focused = null, tapped = null, tapTimer = 0;
    var lit = null, now = null, from = null, to = null, startedAt = 0, frame = 0;

    // 元素属于哪个标签：标签本身，或「作品集」的下拉菜单；标签之间的空隙返回当前亮着的，滑过去时不闪
    function pageOf(target) {
        if (!target || !target.closest || !target.closest('.site-nav nav')) return null;
        var group = target.closest('.portfolio-nav-group');
        var tab = group ? group.querySelector(TABS) : target.closest(TABS);
        return tab ? tab.dataset.page : hovered;
    }
    // 只有正在显示的那套导航能量到尺寸
    function measure(page) {
        for (var i = 0; i < navs.length; i++) {
            var tab = navs[i].querySelector(TABS + '[data-page="' + page + '"]');
            if (!tab || !tab.getClientRects().length) continue;
            var a = tab.getBoundingClientRect(), n = navs[i].getBoundingClientRect();
            return { x: a.left - n.left + navs[i].scrollLeft, y: a.top - n.top, w: a.width, h: a.height };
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
    function step(time) {
        var t = Math.min(1, Math.max(0, (time - startedAt) / DURATION));
        var k = 1 - Math.pow(1 - t, 4);   // 起步快、收尾慢，不回弹
        now = { x: from.x + (to.x - from.x) * k, y: to.y, w: from.w + (to.w - from.w) * k, h: to.h };
        draw();
        frame = t < 1 ? requestAnimationFrame(step) : 0;
    }
    function update() {
        var page = hovered || tapped || focused;
        if (page === lit) return;
        var next = page && measure(page);
        cancelAnimationFrame(frame);
        frame = 0;
        if (next) {
            to = next;
            if (lit && !reduce.matches) {      // 从另一个标签滑过来
                from = now;
                startedAt = performance.now();
                frame = requestAnimationFrame(step);
            } else {                           // 刚进入导航：直接在这个标签上淡入
                now = next;
                draw();
            }
        }
        lit = next ? page : null;
        blocks.forEach(function (block) { block.classList.toggle('is-on', !!lit); });
        navs.forEach(function (nav) {
            nav.querySelectorAll(TABS).forEach(function (tab) { tab.classList.toggle('is-lit', tab.dataset.page === lit); });
        });
    }

    document.addEventListener('pointerover', function (e) {
        if (e.pointerType === 'touch') return;
        hovered = pageOf(e.target);
        update();
    });
    document.documentElement.addEventListener('mouseleave', function () { hovered = null; update(); });
    document.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'touch') return;
        tapped = pageOf(e.target);
        clearTimeout(tapTimer);
        tapTimer = setTimeout(function () { tapped = null; update(); }, TAP);
        update();
    });
    document.addEventListener('focusin', function (e) {
        focused = e.target.matches(':focus-visible') ? pageOf(e.target) : null;
        update();
    });
    document.addEventListener('focusout', function () { focused = null; update(); });
    window.addEventListener('resize', function () { hovered = tapped = null; update(); });
    headers.forEach(function (header) { header.classList.add('has-indicator'); });
})();
