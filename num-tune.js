/*!
 * num-tune.js — 编号调节面板。只在地址后面加 ?num-tune 时出现，平时什么都不做。
 * 「导航编号」和「项目页大数字」两组参数各自独立，对应 index.html :root 里的 --nav-num-* 和 --proj-num-*。
 * 调好后点「复制参数」发给 Claude，再把数值写进 :root。
 */
(function () {
  'use strict';
  if (!/[?&]num-tune\b/.test(location.search)) return;

  // 网站平时只加载 500–900 字重，面板里要能试更细的
  var font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Alumni+Sans:wght@100..900&display=swap';
  document.head.appendChild(font);

  var root = document.documentElement;
  var cs = getComputedStyle(root);
  // [CSS 变量（去掉 --）, 名称, 最小, 最大, 步长, 单位]
  var groups = [
    ['nav', '导航编号', [
      ['nav-num-size', '大小', 16, 60, 1, 'px'],
      ['nav-num-weight', '粗细', 100, 900, 50, ''],
      ['nav-num-a-light', '浅色菜单 深浅', 0, 1, 0.01, ''],
      ['nav-num-a-dark', '深色菜单 深浅', 0, 1, 0.01, ''],
      ['nav-num-a-hover', '鼠标移上去 深浅', 0, 1, 0.01, ''],
      ['nav-num-track', '两个数字的间距', -0.12, 0.12, 0.005, 'em'],
      ['nav-num-gap', '和右边文字的距离', -8, 24, 1, 'px'],
      ['nav-num-y', '上下位置', -8, 8, 0.5, 'px']
    ]],
    ['proj', '项目页大数字', [
      ['proj-num-size', '大小（手机自动按比例缩小）', 160, 640, 4, 'px'],
      ['proj-num-weight', '粗细', 100, 900, 50, ''],
      ['proj-num-a', '深浅', 0, 0.4, 0.005, ''],
      ['proj-num-track', '两个数字的间距', -0.12, 0.12, 0.005, 'em'],
      ['proj-num-x', '左右位置（正数往中间）', -120, 240, 2, 'px'],
      ['proj-num-y', '上下位置', -160, 160, 2, 'px']
    ]]
  ];
  var all = groups[0][2].concat(groups[1][2]);
  var state = {}, initial = {};

  var style = document.createElement('style');
  style.textContent =
    '.num-tune-pin .portfolio-nav-menu{visibility:visible!important;opacity:1!important;pointer-events:auto!important}' +
    '.num-tune-pin .portfolio-nav-panel{transform:none!important}' +
    '#num-tune{position:fixed;right:32px;bottom:16px;z-index:2147483000;width:300px;max-height:calc(100vh - 96px);overflow:auto;box-sizing:border-box;padding:14px 16px;background:rgba(20,18,30,.92);color:#fff;font:12px/1.4 var(--font-body);box-shadow:0 10px 30px rgba(0,0,0,.35)}' +
    '#num-tune h3{margin:14px 0 2px;padding-top:10px;border-top:1px solid #ffffff2e;font-size:13px;font-weight:700;display:flex;justify-content:space-between}' +
    '#num-tune label{display:block;margin-top:8px}#num-tune output{float:right;font-family:var(--font-mono)}' +
    '#num-tune input{width:100%;accent-color:#8f77e9}' +
    '#num-tune button{padding:7px 8px;border:0;background:#ffffff22;color:#fff;font:inherit;cursor:pointer}' +
    '#num-tune button:focus-visible{outline:2px solid #fff;outline-offset:2px}' +
    '#num-tune button[aria-pressed="true"],#num-tune [data-act="copy"]{background:#6733ea}' +
    '#num-tune .row{display:flex;gap:6px;margin-top:8px}#num-tune .row button{flex:1}' +
    '#num-tune [data-act="hide"],#num-tune h3 button{padding:0 4px;background:none;opacity:.75;font-weight:400}' +
    '#num-tune textarea{width:100%;box-sizing:border-box;margin-top:8px;padding:6px;border:0;background:#0006;color:#ddd;font:11px/1.4 var(--font-mono)}' +
    '#num-tune .head{position:sticky;top:-14px;z-index:1;display:flex;justify-content:space-between;align-items:center;margin:-14px -16px 0;padding:10px 16px;background:#14121e}' +
    '#num-tune.is-collapsed>:not(:first-child){display:none}';
  document.head.appendChild(style);

  var panel = document.createElement('div');
  panel.id = 'num-tune';
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-label', '编号调节面板');
  panel.innerHTML =
    '<div class="head"><b style="font-size:13px">编号调节</b><span><button type="button" data-act="copy">复制参数</button> <button type="button" data-act="hide">收起</button></span></div>' +
    '<div class="row"><button type="button" data-view="light">浅色菜单</button><button type="button" data-view="dark">深色菜单</button><button type="button" data-view="proj">项目大数字</button></div>' +
    groups.map(function (g) {
      return '<h3>' + g[1] + '<button type="button" data-reset="' + g[0] + '">恢复这一组</button></h3>' + g[2].map(function (c) {
        return '<label>' + c[1] + ' <output data-out="' + c[0] + '"></output><input type="range" data-key="' + c[0] + '" min="' + c[2] + '" max="' + c[3] + '" step="' + c[4] + '"></label>';
      }).join('');
    }).join('') +
    '<textarea readonly rows="4" aria-label="当前参数"></textarea>';
  document.body.appendChild(panel);
  var box = panel.querySelector('textarea');

  function apply(c, v) {
    state[c[0]] = v;
    root.style.setProperty('--' + c[0], v + c[5]);
    panel.querySelector('[data-key="' + c[0] + '"]').value = v;
    panel.querySelector('[data-out="' + c[0] + '"]').textContent = v + c[5];
    box.value = JSON.stringify(state);
  }
  all.forEach(function (c) {
    initial[c[0]] = parseFloat(cs.getPropertyValue('--' + c[0]));
    apply(c, initial[c[0]]);
  });

  // 菜单固定打开，拖滑杆时鼠标不用停在菜单上
  function view(name) {
    root.classList.toggle('num-tune-pin', name !== 'proj');
    panel.querySelectorAll('[data-view]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.view === name); });
    window.switchPage(name === 'light' ? 'home' : 'portfolio');
    if (name === 'proj') setTimeout(function () {
      var el = document.getElementById('proj-01');
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.4, behavior: 'instant' });
    }, 400);
  }

  panel.addEventListener('input', function (e) {
    var key = e.target.dataset.key;
    if (key) apply(all.find(function (c) { return c[0] === key; }), +e.target.value);
  });
  panel.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.view) view(b.dataset.view);
    else if (b.dataset.reset) groups.find(function (g) { return g[0] === b.dataset.reset; })[2].forEach(function (c) { apply(c, initial[c[0]]); });
    else if (b.dataset.act === 'hide') b.textContent = panel.classList.toggle('is-collapsed') ? '展开' : '收起';
    else if (b.dataset.act === 'copy') {
      (navigator.clipboard ? navigator.clipboard.writeText(box.value) : Promise.reject()).then(function () {
        b.textContent = '已复制'; setTimeout(function () { b.textContent = '复制参数'; }, 1500);
      }, function () { box.focus(); box.select(); });
    }
  });
  view('light');
})();
