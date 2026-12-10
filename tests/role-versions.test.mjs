// 检查按岗位版本的配置：作品 id 都真实存在、没有重复，脚本在署名动画之前加载。
// 运行：node tests/role-versions.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const source = readFileSync(new URL('../role-versions.js', import.meta.url), 'utf8');

const context = { window: { location: { search: '' } }, URLSearchParams, document: { querySelectorAll: () => [] } };
vm.runInNewContext(source, context);
const versions = context.window.ROLE_VERSIONS;
assert.ok(versions && Object.keys(versions).length > 0, 'ROLE_VERSIONS 没有定义');

for (const [key, role] of Object.entries(versions)) {
    assert.ok(role.projects.length > 0, `${key} 版本没有作品`);
    assert.equal(new Set(role.projects).size, role.projects.length, `${key} 版本里有重复作品`);
    for (const id of role.projects) {
        assert.ok(html.includes(`id="${id}"`), `${key} 版本里的作品 ${id} 在 index.html 里找不到`);
    }
    assert.ok(role.signature && role.signature.length <= 23, `${key} 版本的首屏署名太长，手机上会超出屏幕`);
    const shortLink = readFileSync(new URL(`../${key}/index.html`, import.meta.url), 'utf8');
    assert.ok(shortLink.includes(`?role=${key}`), `${key}/index.html 短链接没有指向 ?role=${key}`);
}

const scriptAt = html.indexOf('<script src="role-versions.js"></script>');
const signatureAt = html.indexOf("const signature = document.getElementById('heroSignature');");
assert.ok(scriptAt > 0 && scriptAt < signatureAt, 'role-versions.js 必须在署名动画脚本之前加载');
assert.ok(html.includes('[data-role-hidden] { display: none !important; }'), '缺少隐藏规则');

console.log(`PASS: ${Object.keys(versions).join(', ')} 版本配置有效`);
