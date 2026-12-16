// 站点是直角报纸风（用户 2026-12-14 / 2026-12-16）：不用圆角和胶囊形。
// 这个检查防止新加的代码又带进圆角。确实需要圆的东西写进下面的白名单。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

// 1. Tailwind 圆角类：只允许小圆点、加载转圈、对比滑块的圆形把手
const ROUND_OK = /(^|\s)(w-1\.5|w-2|w-\[2px\]|animate-spin|project-compare-knob)(\s|$)/;
const bad = [];
for (const [, cls] of html.matchAll(/class="([^"]*)"/g)) {
    if (!/(^|\s)([a-z0-9-]+:)*rounded(-[a-z0-9]+)?(\s|$)/.test(cls)) continue;
    if (/(^|\s)rounded-full(\s|$)/.test(cls) && ROUND_OK.test(cls) && !/(^|\s)([a-z0-9-]+:)*rounded(-(sm|md|lg|xl|2xl|3xl))?(\s|$)/.test(cls)) continue;
    bad.push(cls.slice(0, 120));
}
assert.deepEqual(bad, [], 'these elements still use Tailwind rounded classes:\n' + bad.join('\n'));

// 2. 页面里的 CSS：border-radius 只能是 0，白名单里的选择器除外
const RADIUS_OK = [
    '.hero-cover-links .hero-headline--chapters > a',   // 键盘焦点框，.05em 几乎看不出
    '.ab-legend i',                                     // 图表图例的短线
    '.lumina-frame',                                    // Lumina 软件窗口样机，属于作品本身
    '.lumina-frame__bar i',                             // 样机窗口的三个小圆点
    '.skill-chip__icon',                                // 软件图标本身就是圆角方块
];
const css = html.slice(0, html.indexOf('<link rel="stylesheet" href="tailwind.css">'));
const offenders = [];
for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = m[1].trim().split('\n').pop().trim();
    const radius = m[2].match(/border-radius:\s*([^;]+)/);
    if (!radius || /^(0(px)?|inherit)$/.test(radius[1].trim())) continue;
    if (RADIUS_OK.includes(selector)) continue;
    offenders.push(`${selector} → ${radius[1].trim()}`);
}
assert.deepEqual(offenders, [], 'these CSS rules still round corners:\n' + offenders.join('\n'));
