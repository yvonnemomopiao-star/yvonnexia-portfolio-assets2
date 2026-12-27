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
assert.match(tailwind, /\.font-display{font-family:var\(--font-display\)}/);
assert.doesNotMatch(tailwind, /font-family:ui-(sans-serif|monospace)/);
console.log('fonts: ok');
