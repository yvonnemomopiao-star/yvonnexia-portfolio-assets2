/*!
 * hero-tune.js — 首页新版的调节面板。只在地址后面加 ?hero-tune 时出现，平时什么都不做。
 *
 * 用法：打开 https://<预览地址>/?hero-tune ，拖动滑杆对着真实页面调，满意后点「复制参数」，把复制出来的一行发给 Claude，
 * 再把数值写进 index.html（#home.hero-v2 的 CSS 变量和 data-ripple-* 属性）。
 */
(function () {
  'use strict';
  if (!/[?&]hero-tune\b/.test(location.search)) return;
  var home = document.getElementById('home');
  if (!home || !home.classList.contains('hero-v2')) return;

  var cs = getComputedStyle(home);
  function cssNum(name, d) { var v = parseFloat(cs.getPropertyValue(name)); return isNaN(v) ? d : v; }
  function ripple() { return window.textRipple && window.textRipple.get ? window.textRipple.get() || {} : {}; }

  // 颜色存成 "R, G, B"（CSS 变量），取色器用 #rrggbb
  function cssHex(name) {
    return '#' + cs.getPropertyValue(name).split(',').map(function (n) { return ('0' + (+n).toString(16)).slice(-2); }).join('');
  }
  function setRgb(name, hex) {
    home.style.setProperty(name, [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16); }).join(', '));
  }

  // [键, 名称, 'color', 色板, 空, 读取初始值, 应用] 或
  // [键, 名称, 最小, 最大, 步长, 读取初始值, 应用]
  var controls = [
    ['glowA', '文字外发光 不透明度', 0, 0.6, 0.01,
      function () { return cssNum('--hero-glow-a', 0.15); },
      function (v) { home.style.setProperty('--hero-glow-a', v); }],
    ['glowColor', '文字外发光 颜色', 'color', ['#ffffee', '#ffffff', '#d8dcfe', '#b2b8f8', '#8f77e9', '#6733ea'], null,
      function () { return cssHex('--hero-glow-rgb'); },
      function (v) { setRgb('--hero-glow-rgb', v); }],
    ['glowSize', '文字外发光 大小（cqw，1 ≈ 稿子里 24px）', 0, 5, 0.05,
      function () { return cssNum('--hero-glow-size', 1.67); },
      function (v) { home.style.setProperty('--hero-glow-size', v); }],
    ['glowSpread', '文字外发光 扩展（0–1，PS 的扩展 %）', 0, 1, 0.01,
      function () { return cssNum('--hero-glow-spread', 0.14); },
      function (v) { home.style.setProperty('--hero-glow-spread', v); }],
    ['bgMix', '背景 PS 叠加强度（0 = 旧背景，100 = 你的 PS）', 0, 100, 1,
      function () { return cssNum('--hero-bg-mix', 100); },
      function (v) { home.style.setProperty('--hero-bg-mix', v + '%'); }],
    ['byWeight', 'DESIGNED BY 字重（100–900）', 100, 900, 50,
      function () { return cssNum('--hero-by-weight', 750); },
      function (v) { home.style.setProperty('--hero-by-weight', v); if (window.textRipple) window.textRipple.refresh(); }],
    ['robotGlowA', '机器人外发光 不透明度', 0, 0.6, 0.01,
      function () { return cssNum('--hero-robot-glow-a', 0.13); },
      function (v) { home.style.setProperty('--hero-robot-glow-a', v); }],
    ['robotGlowColor', '机器人外发光 颜色', 'color', ['#aba3c3', '#ffffff', '#d8dcfe', '#b2b8f8', '#8f77e9', '#6733ea'], null,
      function () { return cssHex('--hero-robot-glow-rgb'); },
      function (v) { setRgb('--hero-robot-glow-rgb', v); }],
    ['robotY', '机器人位置 上下（% 屏高）', 40, 60, 0.1,
      function () { return 50; },
      function (v) { home.style.setProperty('--robot-y', 'calc(' + v + '% + var(--robot-oy) + var(--robot-dy))'); }],
    ['robotX', '机器人位置 左右（% 屏宽）', 40, 60, 0.1,
      function () { return 50; },
      function (v) { home.style.setProperty('--robot-x', 'calc(' + v + '% + var(--robot-dx))'); }],
    ['robotHole', '标题在机器人处挖空的半径（px，发光从这里开始）', 100, 400, 1,
      // 数值按机器人原大（半径 178px）算，写成相对 --robot-r 的偏移，缩放窗口时挖空才会跟着机器人一起变（写死 px 会对不上）
      function () { return window.heroRobot ? Math.round(window.heroRobot.r + 178 * (1 - cssNum('--robot-s', 1))) : 179; },
      function (v) { home.style.setProperty('--robot-hole', 'calc(var(--robot-r) + ' + (v - 178) + 'px)'); }],
    ['robotFeather', '挖空边缘柔边（px）', 0, 40, 1,
      function () { return cssNum('--robot-feather', 8); },
      function (v) { home.style.setProperty('--robot-feather', v + 'px'); }],
    ['rippleOpacity', '水波小字 不透明度', 0, 0.8, 0.01,
      function () { return ripple().opacity != null ? ripple().opacity : 0.3; },
      function (v) { if (window.textRipple) window.textRipple.set({ opacity: v }); }],
    ['clearPad', '字周围让位的宽度（× 字号）', 0, 0.4, 0.005,
      function () { return ripple().clearPad != null ? ripple().clearPad : 0.09; },
      function (v) { if (window.textRipple) window.textRipple.set({ clearPad: v }); }]
  ];

  var state = {};
  var panel = document.createElement('div');
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-label', '首页调节面板');
  panel.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:2147483000;width:320px;max-height:80vh;overflow:auto;' +
    'padding:14px 16px;border-radius:12px;background:rgba(20,18,30,.88);color:#fff;font:12px/1.4 Inter,system-ui,sans-serif;' +
    'box-shadow:0 10px 30px rgba(0,0,0,.35);backdrop-filter:blur(8px)';
  var html = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
    '<b style="font-size:13px">首页调节</b><button type="button" data-act="hide" style="all:unset;cursor:pointer;opacity:.7">收起</button></div>';
  controls.forEach(function (c) {
    html += '<label style="display:block;margin:10px 0 2px">' + c[1] + ' <span data-out="' + c[0] + '" style="float:right;font-family:monospace"></span></label>' +
      (c[2] === 'color'
        ? '<input type="color" data-key="' + c[0] + '" list="hero-tune-' + c[0] + '" aria-label="' + c[1] + '" style="width:100%;height:28px;padding:0;border:0;background:none;cursor:pointer">' +
          '<datalist id="hero-tune-' + c[0] + '">' + c[3].map(function (h) { return '<option value="' + h + '">'; }).join('') + '</datalist>'
        : '<input type="range" data-key="' + c[0] + '" min="' + c[2] + '" max="' + c[3] + '" step="' + c[4] + '" style="width:100%">');
  });
  html += '<div style="display:flex;gap:8px;margin-top:12px"><button type="button" data-act="copy" style="flex:1;padding:8px;border:0;border-radius:8px;background:#6733ea;color:#fff;cursor:pointer">复制参数</button>' +
    '<button type="button" data-act="reset" style="padding:8px 10px;border:0;border-radius:8px;background:#ffffff22;color:#fff;cursor:pointer">恢复</button></div>' +
    '<textarea data-out="json" readonly rows="3" style="width:100%;margin-top:8px;font:11px monospace;background:#0006;color:#ddd;border:0;border-radius:6px;padding:6px"></textarea>';
  panel.innerHTML = html;
  document.body.appendChild(panel);

  function show() {
    controls.forEach(function (c) { panel.querySelector('[data-out="' + c[0] + '"]').textContent = state[c[0]]; });
    panel.querySelector('[data-out="json"]').value = JSON.stringify(state);
  }
  var initial = {};
  function init() {
    controls.forEach(function (c) {
      var v = c[2] === 'color' ? c[5]() : +(+c[5]()).toFixed(3);
      initial[c[0]] = state[c[0]] = v;
      panel.querySelector('[data-key="' + c[0] + '"]').value = v;
    });
    show();
  }
  panel.addEventListener('input', function (e) {
    var key = e.target.getAttribute('data-key');
    if (!key) return;
    var c = controls.filter(function (x) { return x[0] === key; })[0], v = c[2] === 'color' ? e.target.value : +e.target.value;
    state[key] = v; c[6](v);
    show();
  });
  panel.addEventListener('click', function (e) {
    var act = e.target.getAttribute('data-act');
    if (act === 'hide') {
      var collapsed = panel.getAttribute('data-collapsed') === '1';
      panel.setAttribute('data-collapsed', collapsed ? '0' : '1');
      Array.prototype.forEach.call(panel.children, function (n, i) { if (i) n.style.display = collapsed ? '' : 'none'; });
      e.target.textContent = collapsed ? '收起' : '展开';
    } else if (act === 'copy') {
      var txt = JSON.stringify(state), ta = panel.querySelector('[data-out="json"]');
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () {
        e.target.textContent = '已复制'; setTimeout(function () { e.target.textContent = '复制参数'; }, 1500);
      }, function () { ta.focus(); ta.select(); });
    } else if (act === 'reset') {
      controls.forEach(function (c) {
        state[c[0]] = initial[c[0]]; c[6](initial[c[0]]);
        panel.querySelector('[data-key="' + c[0] + '"]').value = initial[c[0]];
      });
      show();
    }
  });
  // text-ripple.js 也是 defer，排在这个文件前面，执行到这里时 window.textRipple 已经挂好
  init();
})();
