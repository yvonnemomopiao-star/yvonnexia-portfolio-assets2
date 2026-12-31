// 全站只用三款字体（Style Guide · Typography）：Alumni Sans、Inter + 微软雅黑、IBM Plex Mono。
// 字体名只写在 :root 的 --font-* 变量里，其他地方一律引用变量。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const html = read('index.html');
const css = html.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@font-face\s*{[^}]*}/g, '');

const allowed = /^(var\(--font-(body|display|mono)\)(, 'Microsoft YaHei', sans-serif)?|inherit)$/;
for (const [, value] of css.matchAll(/(?<![-\w])font-family:\s*([^;}"]+)/g)) {
    assert.match(value.trim(), allowed, `font-family 要用 --font-* 变量，现在是：${value}`);
}
for (const [, value] of css.matchAll(/(?<![-\w])font:\s*([^;}"]+)/g)) {
    assert.match(value.trim(), /var\(--font-(body|display|mono)\)$|^inherit$/, `font 简写要用 --font-* 变量，现在是：${value}`);
}

const variable = (name) => css.match(new RegExp(`--font-${name}:\\s*([^;]+);`))[1];
assert.match(variable('body'), /^'CJK Punctuation', Inter, 'Microsoft YaHei'/);
assert.match(variable('display'), /^'Alumni Sans'/);
assert.match(variable('mono'), /^'IBM Plex Mono'/);

// 从 Google Fonts 加载的只有这三款，而且 font-black（900）真的有对应的 Inter 字重
const link = html.match(/fonts\.googleapis\.com\/css2\?([^"]+)/)[1];
const families = [...link.matchAll(/family=([^:&]+)/g)].map((m) => m[1]);
assert.deepEqual(families.sort(), ['Alumni+Sans', 'IBM+Plex+Mono', 'Inter']);
assert.match(link, /Inter:wght@[\d;]*900/);

// 生成的 tailwind.css 也要跟上配置（改了配置要跑 scripts/build-css.sh）
const tailwind = read('tailwind.css');
assert.match(tailwind, /\.font-mono{font-family:var\(--font-mono\)}/);
assert.doesNotMatch(tailwind, /font-family:ui-(sans-serif|monospace)/);
// 最小字号 11px。首屏日期行和定位小字用 cqw 随版面缩放，不在检查范围内。
const MIN = 11;
for (const [rule, size] of css.matchAll(/(?<![-\w])font(?:-size)?:[^;}"]*?(?<![\w.])(\d*\.?\d+)px/g)) {
    assert.ok(Number(size) >= MIN, `字号低于 ${MIN}px：${rule}`);
}
// 作品区里的 text-[8px] / text-[10px] 由 #view-portfolio 的样式抬到 11 / 12px，其他地方不能写更小的
assert.match(css, /#view-portfolio \.text-\\\[8px\\\] { font-size: 11px; }/);
assert.match(css, /#view-portfolio \.text-\\\[10px\\\], #view-portfolio \.text-\\\[11px\\\] { font-size: 12px; }/);
const start = html.indexOf('<div id="view-portfolio"');
const end = html.indexOf('<!-- 结束视图 B');
assert.ok(start > 0 && end > start);
const classSizes = (text) => [...text.matchAll(/text-\[(\d*\.?\d+)px\]/g)].map((m) => Number(m[1]));
for (const size of classSizes(html.slice(0, start) + html.slice(end))) assert.ok(size >= MIN, `text-[${size}px] 低于 ${MIN}px`);
for (const size of classSizes(html.slice(start, end))) assert.ok(size >= MIN || size === 8 || size === 10, `作品区 text-[${size}px] 没有被抬到 ${MIN}px`);
console.log('fonts: ok');

// 等宽字体里的中文要先落到微软雅黑 / 苹方，不能先碰到 monospace（中文 Windows 会给新宋体）
const monoStack = html.match(/--font-mono:\s*([^;]+);/)[1];
assert.ok(monoStack.indexOf('Microsoft YaHei') > -1 && monoStack.indexOf('Microsoft YaHei') < monoStack.lastIndexOf('monospace'), '--font-mono 里微软雅黑要排在 monospace 前面');
