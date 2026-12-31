// 圆角规则（用户 2026-12-31，见 Style Guide · Corner radius）：
// 内容（图片、面板、小角标）4px；界面（导航、菜单、弹窗）8px；能点的按钮用胶囊形；软件图标和样机 12px。
// 数值只写在 :root 的 --radius-* 里，这个检查防止以后又冒出新的圆角。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const html = read('index.html');
const css = html.replace(/\/\*[\s\S]*?\*\//g, '');

// 1. Tailwind 只能用 rounded、rounded-lg、rounded-full
for (const [, list] of html.matchAll(/class="([^"]*)"/g)) {
    for (const cls of list.split(/\s+/)) {
        if (!/^(?:[a-z0-9-]+:)*rounded(?:-|$)/.test(cls)) continue;
        assert.match(cls, /^rounded(-lg|-full)?$/, `圆角类不在规则里：${cls}`);
    }
}

// 2. 页面 CSS 用变量。例外：正圆、继承、直角、滚动条、焦点框、2px 图例线
const allowed = /^(var\(--radius-(box|ui|pill|app)\)|0|50%|inherit|\.05em|2px)$/;
for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (/custom-scrollbar|veyra-process__steps/.test(selector)) continue; // PR #43 会改写这两处
    for (const [, value] of body.matchAll(/border-radius:\s*([^;]+)/g)) {
        assert.match(value.trim(), allowed, `${selector.trim()} 的圆角要用 --radius-* 变量，现在是：${value}`);
    }
}

// 3. 生成的 tailwind.css 要跟上配置（改了 class 要跑 scripts/build-css.sh）
const tailwind = read('tailwind.css');
assert.match(tailwind, /\.rounded-lg{border-radius:var\(--radius-ui\)}/);
assert.doesNotMatch(tailwind, /\.rounded-(md|xl|2xl){/);
