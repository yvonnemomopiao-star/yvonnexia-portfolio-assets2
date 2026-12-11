/*
 * 按岗位切换作品集版本
 * ------------------------------------------------------------
 * 同一个网站，不同链接看到不同版本：
 *   完整版   ……/            （不带参数，和以前一模一样）
 *   AIGC 版  ……/?role=aigc   或短链接 ……/aigc/
 *   UI 版    ……/?role=ui     或短链接 ……/ui/
 *
 * 作品内容只在 index.html 里维护一份。这里只决定「每个版本放哪些作品、按什么顺序」，
 * 以及首屏署名、个人简介、网页标题这几处文字。
 * 作品卡片里某段文字只想在某个版本出现：在 index.html 里给它加 data-role-only="aigc"，
 * 原来那段加 data-role-except="aigc"（目前用在 Lumina 卡片）。
 * 想调整某个版本：改下面 projects 数组里的作品 id 和顺序即可。
 * 作品 id 对照（index.html 里每个作品外层 div 的 id）：
 *   proj-01 MV 场景概念    proj-02 K-POP AIMV 宣发   proj-03 MV 投流广告
 *   proj-04 舞台视效       proj-05 音乐节海报         proj-06 Q 版手办
 *   proj-07 LoRA 炼制      proj-08 互动粒子实验
 *   proj-ui-01 图标 A/B 测试   proj-ui-02 Veyra   proj-ui-03 Lumina
 *   proj-09 欧美卡通 RPG   proj-10 女性向换装         proj-11 日本动画场景
 * 版本里的编号（01、02……）会按显示顺序自动重排，不用手改。
 */
(function () {
    'use strict';

    var ROLE_VERSIONS = {
        aigc: {
            pageTitle: 'Yvonne (Yijing) Xia · AI Content & Visual Design',
            signature: 'AI VISUAL BY YVONNE XIA',
            summary: [
                '视觉设计师，做过 K-pop 娱乐、游戏原画和日本动画场景美术，审美把控扎实，能适配多种视觉风格。',
                '近两年专注把 AI 用进真实的内容生产：从 MV 概念、宣发物料到海外投流广告，用「AI 生成 + 3D（Blender）辅助 + 人工精修」的流程稳定交付商用画面；也训练专属 LoRA 保证风格一致，并用 AI 编程工具自建 AIGC 工作台，把零散的生成步骤整理成可复用的流程。'
            ],
            // 完整版去掉「互动视觉实验」（proj-08），其余全部保留
            projects: [
                'proj-01', 'proj-02', 'proj-03', 'proj-04', 'proj-05', 'proj-06',
                'proj-07',
                'proj-ui-03', 'proj-ui-01', 'proj-ui-02',
                'proj-09', 'proj-10', 'proj-11'
            ],
            // 章节目录的描述文字（按原来指向的作品 id 改写）
            chapterText: {
                'proj-07': 'AI 模型探索 · 专属 LoRA 模型炼制与风格克隆'
            }
        },
        ui: {
            pageTitle: 'Yvonne (Yijing) Xia · UI / Product Design',
            signature: 'UI DESIGN BY YVONNE XIA',
            summary: [
                '视觉设计师出身，做过游戏原画、K-pop 视觉和上线 App 的图标设计。现在借助 AI 编程工具独立做产品，从写规格文档、搭框架，到界面精修和设计验收都自己完成。',
                '我的 UI 流程：先用 vibe coding 搭出可运行的原型并锁定整体框架，再把样式剥成灰稿、导出到 Figma 精修，最后用自己整理的风格提取 skill 把视觉风格还原回代码。正在开发的 Veyra 就是这样做出来的。'
            ],
            projects: [
                'proj-ui-02', 'proj-ui-03', 'proj-ui-01',
                'proj-01', 'proj-05'
            ]
        }
    };

    var params = new URLSearchParams(window.location.search);
    var roleKey = (params.get('role') || '').toLowerCase();
    var role = ROLE_VERSIONS[roleKey];
    window.ROLE_VERSIONS = ROLE_VERSIONS;

    // 某个版本专用的文字：data-role-only="aigc" 只在该版本显示，data-role-except="aigc" 在该版本隐藏
    var activeKey = role ? roleKey : '';
    var hasRole = function (el, attr) { return (el.getAttribute(attr) || '').split(/\s+/).indexOf(activeKey) >= 0; };
    document.querySelectorAll('[data-role-only]').forEach(function (el) {
        if (!hasRole(el, 'data-role-only')) el.setAttribute('data-role-hidden', '');
    });
    document.querySelectorAll('[data-role-except]').forEach(function (el) {
        if (hasRole(el, 'data-role-except')) el.setAttribute('data-role-hidden', '');
    });

    if (!role) return;

    document.documentElement.dataset.role = roleKey;
    if (role.pageTitle) document.title = role.pageTitle;

    var hide = function (el) { if (el) el.setAttribute('data-role-hidden', ''); };
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };

    // 1. 首屏署名（必须在署名逐字动画脚本之前改好文字）
    var signature = document.getElementById('heroSignature');
    if (signature && role.signature) {
        signature.textContent = role.signature;
        signature.setAttribute('aria-label', role.signature);
    }

    // 2. 个人简介
    var summary = document.querySelector('.about-card__summary');
    if (summary && role.summary) {
        summary.textContent = '';
        role.summary.forEach(function (text) {
            var p = document.createElement('p');
            p.textContent = text;
            summary.appendChild(p);
        });
    }

    // 3. 作品区：按「分类标题 + 它下面的作品」分组
    var portfolio = document.getElementById('portfolio');
    if (!portfolio) return;
    var groups = [];
    var current = null;
    Array.prototype.forEach.call(portfolio.children, function (el) {
        if (el.tagName !== 'DIV') return;
        if (el.id && el.id.indexOf('proj-') === 0) {
            if (current) current.projects.push(el);
        } else {
            current = { header: el, projects: [] };
            groups.push(current);
        }
    });

    var wanted = role.projects.filter(function (id) { return document.getElementById(id); });
    var rank = function (id) { var i = wanted.indexOf(id); return i < 0 ? Infinity : i; };
    var groupOf = function (id) {
        for (var i = 0; i < groups.length; i++) {
            if (groups[i].header.id === id) return groups[i];
            for (var j = 0; j < groups[i].projects.length; j++) {
                if (groups[i].projects[j].id === id) return groups[i];
            }
        }
        return null;
    };

    groups.forEach(function (g) {
        g.visible = g.projects.filter(function (p) { return rank(p.id) !== Infinity; })
            .sort(function (a, b) { return rank(a.id) - rank(b.id); });
        g.rank = g.visible.length ? rank(g.visible[0].id) : Infinity;
    });
    var shownGroups = groups.filter(function (g) { return g.visible.length; })
        .sort(function (a, b) { return a.rank - b.rank; });

    // 隐藏没选中的分类和作品，再把选中的按顺序排到最前面
    groups.forEach(function (g) {
        if (!g.visible.length) hide(g.header);
        g.projects.forEach(function (p) { if (g.visible.indexOf(p) < 0) hide(p); });
    });
    var ordered = document.createDocumentFragment();
    var numberOf = {};
    var count = 0;
    shownGroups.forEach(function (g) {
        ordered.appendChild(g.header);
        g.visible.forEach(function (p) {
            ordered.appendChild(p);
            count += 1;
            numberOf[p.id] = pad(count);
            // 背景大编号：重新编号，并保持左右交替
            var big = p.querySelector(':scope > .select-none.pointer-events-none');
            if (big && /^\d+$/.test(big.textContent.trim())) {
                big.textContent = numberOf[p.id];
                var left = count % 2 === 1;
                big.classList.toggle('-left-4', left);
                big.classList.toggle('md:-left-12', left);
                big.classList.toggle('right-0', !left);
                big.classList.toggle('md:-right-12', !left);
            }
        });
    });
    portfolio.insertBefore(ordered, portfolio.firstChild);
    // 第一个分类标题不需要额外的上边距
    shownGroups.forEach(function (g, i) { g.header.classList.toggle('md:mt-48', i > 0); });

    // 4. 顶部导航的作品下拉菜单（浅色、深色两套）
    document.querySelectorAll('.portfolio-nav-panel').forEach(function (panel) {
        var navGroups = [];
        panel.querySelectorAll('h4').forEach(function (h4) {
            var box = h4.parentElement;
            var list = h4.nextElementSibling;
            var links = list ? Array.prototype.slice.call(list.querySelectorAll('a[data-target]')) : [];
            var g = links.length ? groupOf(links[0].getAttribute('data-target')) : null;
            navGroups.push({ box: box, list: list, links: links, group: g });
        });
        navGroups.forEach(function (ng) {
            ng.links.forEach(function (a) {
                var id = a.getAttribute('data-target');
                if (!numberOf[id]) { hide(a); return; }
                var num = a.querySelector('div');
                if (num) num.textContent = numberOf[id];
            });
            // 按「企划 I / II / III」小标题切段：段内按版本顺序重排，整段没有可见作品就隐藏小标题
            var segments = [{ label: null, links: [] }];
            Array.prototype.forEach.call(ng.list.children, function (el) {
                if (el.tagName === 'A') segments[segments.length - 1].links.push(el);
                else if (el.tagName === 'DIV') segments.push({ label: el, links: [] });
            });
            segments.forEach(function (seg) {
                var shownLinks = seg.links.filter(function (a) { return numberOf[a.getAttribute('data-target')]; });
                if (seg.label && !shownLinks.length) hide(seg.label);
                if (!shownLinks.length) return;
                var tail = seg.links[seg.links.length - 1].nextSibling;
                shownLinks.sort(function (a, b) { return rank(a.getAttribute('data-target')) - rank(b.getAttribute('data-target')); })
                    .forEach(function (a) { ng.list.insertBefore(a, tail); });
            });
        });
        // 分组按版本顺序重排：第一组放左栏，其余放右栏
        var shown = navGroups.filter(function (ng) { return ng.group && shownGroups.indexOf(ng.group) >= 0; })
            .sort(function (a, b) { return shownGroups.indexOf(a.group) - shownGroups.indexOf(b.group); });
        navGroups.forEach(function (ng) { if (shown.indexOf(ng) < 0) hide(ng.box); });
        if (!shown.length) return;
        var leftCol = document.createElement('div');
        var rightCol = document.createElement('div');
        rightCol.className = 'flex flex-col gap-6';
        shown.forEach(function (ng, i) { (i === 0 ? leftCol : rightCol).appendChild(ng.box); });
        panel.textContent = '';
        panel.appendChild(leftCol);
        if (shown.length > 1) panel.appendChild(rightCol);
        else panel.classList.remove('grid-cols-2');
    });

    // 5. 首屏下方的作品章节目录
    var chapterNav = document.querySelector('#work-chapters nav');
    if (chapterNav) {
        var chapters = Array.prototype.slice.call(chapterNav.querySelectorAll('a[data-target]'));
        chapters.forEach(function (a) {
            var g = groupOf(a.getAttribute('data-target'));
            var idx = g ? shownGroups.indexOf(g) : -1;
            a.dataset.roleOrder = idx;
            var custom = role.chapterText && role.chapterText[a.getAttribute('data-target')];
            var desc = a.querySelector('.chapter-directory__description');
            if (custom && desc) desc.textContent = custom;
            if (idx < 0) { hide(a); return; }
            // 原来指向的作品被隐藏了，就改指向这一组第一个可见作品
            var target = document.getElementById(a.getAttribute('data-target'));
            if (target && target.hasAttribute('data-role-hidden')) {
                a.setAttribute('data-target', g.visible[0].id);
                a.setAttribute('href', '#' + g.visible[0].id);
            }
        });
        chapters.filter(function (a) { return !a.hasAttribute('data-role-hidden'); })
            .sort(function (a, b) { return a.dataset.roleOrder - b.dataset.roleOrder; })
            .forEach(function (a) { chapterNav.appendChild(a); });
    }
})();
