#!/usr/bin/env node
/**
 * providerLabel 回归用例（供应商显示名）。
 *
 * 有些 provider 插件的 DISPLAY_NAME 自带 `DSH ` 前缀（dsh-commandcode-go 的
 * "DSH CommandCode Go"、dsh-opencode-go 的 "DSH OpenCode Go"）。这串前缀不承载
 * 信息，选择器里显示时去掉。
 *
 * 跑法：node test/provider-label.mjs
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, '..', 'client.js'), 'utf8');
const fnMatch = src.match(/function providerLabel\(provider\)\s*\{[\s\S]*?\n    \}/);
// providerLabel 依赖模块级的白名单常量，一起抽出来，否则执行时 ReferenceError
const setMatch = src.match(/const SHORTENED_PROVIDERS = new Set\(\[[^\]]*\]\);/);
if (fnMatch === null || setMatch === null) {
  console.error('❌ 在 client.js 里找不到 providerLabel 或 SHORTENED_PROVIDERS，结构变了需要人工看一眼');
  process.exit(1);
}
const providerLabel = new Function(setMatch[0] + '\n return ' + fnMatch[0])();

let failed = 0;
const expect = (input, want, note) => {
  const got = providerLabel(input);
  const ok = got === want;
  if (!ok) failed += 1;
  console.log(`${ok ? '✅' : '❌'} ${JSON.stringify(input?.name)} → ${JSON.stringify(got)}${ok ? '' : `（期望 ${JSON.stringify(want)}）`}  ${note ?? ''}`);
};

console.log('── 白名单内：去 DSH 前缀 + 去结尾 Go ──');
expect({ id: 'dsh-commandcode-go', name: 'DSH CommandCode Go' }, 'CommandCode');
expect({ id: 'dsh-opencode-go', name: 'DSH OpenCode Go' }, 'OpenCode');
expect({ id: 'dsh-opencode-go', name: 'DSH OpenCode' }, 'OpenCode', '没有 Go 后缀时只去前缀');
expect({ id: 'dsh-opencode-go', name: 'OpenCode Go' }, 'OpenCode', '没有 DSH 前缀时只去 Go');
expect({ id: 'dsh-commandcode-go', name: 'dsh  commandcode  go' }, 'commandcode', '不区分大小写、多空格');

console.log('\n── 白名单外：一律原样（这是白名单的意义）──');
expect({ id: 'qoder', name: 'Qoder' }, 'Qoder');
expect({ id: 'x', name: 'XD Pool (国际版)' }, 'XD Pool (国际版)');
expect({ id: 'other-go', name: 'Some Vendor Go' }, 'Some Vendor Go', '非白名单 provider 即使以 Go 结尾也不裁');
expect({ id: 'other', name: 'DSH Something' }, 'DSH Something', '非白名单 provider 即使带 DSH 前缀也不裁');
expect({ id: 'x', name: 'Google' }, 'Google');
expect({ id: 'x', name: 'Go Lang' }, 'Go Lang', 'Go 在开头');

console.log('\n── 白名单内的边界 ──');
expect({ id: 'dsh-opencode-go', name: 'DSHX Foo Go' }, 'DSHX Foo', '开头是 DSHX 不误伤，但结尾 Go 仍去掉');
expect({ id: 'dsh-opencode-go', name: 'Foo DSH Bar Go' }, 'Foo DSH Bar', 'DSH 在中间不去，但结尾 Go 去掉');
// 先去掉 `DSH ` 前缀剩 `Go`，此时 `Go` 前面没有空白，结尾规则不再匹配 →
// 结果是 `Go` 而不是空。这个顺序是有意的：先删前缀，避免 `DSH Go` 被整段吃掉。
expect({ id: 'dsh-opencode-go', name: 'DSH Go' }, 'Go', '先删前缀后剩 Go，不再被后缀规则吃掉');
expect({ id: 'dsh-opencode-go', name: 'Go' }, 'Go', '只剩 Go：裁空后回落到原名');

console.log('\n── 回落 ──');
expect({ id: 'only-id' }, 'only-id', '没有 name');
expect({ id: 'only-id', name: '' }, 'only-id', 'name 为空串');
expect({}, '', '什么都没有 → 空串而不是 undefined');

console.log(`\n${failed === 0 ? '✅ 全部通过' : `❌ ${failed} 项失败`}`);
process.exitCode = failed === 0 ? 0 : 1;
