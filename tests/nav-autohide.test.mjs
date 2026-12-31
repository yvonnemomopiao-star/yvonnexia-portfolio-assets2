// 手机导航：下滑收起、上滑出现、跳转时收起；电脑版一直显示
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const code = readFileSync(new URL('../nav-autohide.js', import.meta.url), 'utf8');
function run(phone) {
    const on = {}; let hidden = false;
    const window = { scrollY: 0, innerHeight: 800, matchMedia: () => ({ matches: phone }), addEventListener: (type, fn) => { (on[type] ||= []).push(fn); } };
    const documentElement = { scrollHeight: 5000, toggleAttribute: (_, value) => { hidden = value; }, hasAttribute: () => hidden };
    vm.runInNewContext(code, { window, document: { documentElement }, requestAnimationFrame: fn => fn() });
    return { window, to(y) { window.scrollY = y; on.scroll.forEach(fn => fn()); return hidden; }, touch() { on.touchstart.forEach(fn => fn()); } };
}
const phone = run(true);
assert.equal(phone.to(40), false, '页面顶部不收起');
assert.equal(phone.to(400), true, '往下滑收起');
assert.equal(phone.to(390), true, '轻微抖动不出现');
assert.equal(phone.to(360), false, '往上滑出现');
assert.equal(phone.to(400), true);
phone.window.hideNavForJump();
assert.equal(phone.to(200), true, '往上跳转时也收起');
phone.touch();
assert.equal(phone.to(150), false, '手指接管后恢复上滑出现');
assert.equal(phone.to(4200), true);
assert.equal(phone.to(4260), true); assert.equal(phone.to(4200), true, '底部回弹不算上滑');
phone.touch(); phone.to(4000);
assert.equal(phone.to(0), false, '回到顶部时显示');
const desktop = run(false);
assert.equal(desktop.to(2000), false, '电脑版不收起');
console.log('nav-autohide ok');
