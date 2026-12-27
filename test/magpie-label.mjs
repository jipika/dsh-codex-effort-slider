#!/usr/bin/env node
/**
 * Magpie 路由渠道名与模型显示名统一回归用例。
 *
 * 跑法：node test/magpie-label.mjs
 */
import { grabConst, grabFunction } from './extract.mjs';

const fnSrc = [
  grabConst('SHORTENED_PROVIDERS'),
  grabFunction('baseModelName'),
  grabFunction('providerLabel'),
  grabFunction('isMagpieProvider'),
  grabFunction('magpieUpstreamLabel'),
  grabFunction('sourceProviderLabel'),
  grabFunction('sourceModelName'),
  'return { isMagpieProvider, magpieUpstreamLabel, sourceProviderLabel, sourceModelName };',
].join('\n');

const { sourceProviderLabel, sourceModelName } = new Function(fnSrc)();

let failed = 0;
const check = (label, got, want) => {
  const ok = got === want;
  if (!ok) failed += 1;
  console.log(`${ok ? '✅' : '❌'} ${label}: ${JSON.stringify(got)}${ok ? '' : `（期望 ${JSON.stringify(want)}）`}`);
};

const magpie = { id: 'magpie', name: 'Magpie' };
const magpieResp = { id: 'magpie-responses', name: 'Magpie · Responses' };
const magpieAnth = { id: 'magpie-anthropic', name: 'Magpie · Anthropic' };

console.log('── Magpie 渠道名与模型名拆分统一 ──');
check('agy-tui 渠道名', sourceProviderLabel(magpie, { id: 'agy-tui/gemini-4-neon', name: 'Gemini Neon · Antigravity (agy TUI)' }), 'Magpie · Antigravity');
check('agy-tui 模型名', sourceModelName(magpie, { id: 'agy-tui/gemini-4-neon', name: 'Gemini Neon · Antigravity (agy TUI)' }), 'Gemini Neon');

check('responses 路由去协议后缀', sourceProviderLabel(magpieResp, { id: 'codex/gpt-6.3-astra', name: 'GPT-6.3 Astra · ChatGPT' }), 'Magpie · ChatGPT');
check('responses 模型名', sourceModelName(magpieResp, { id: 'codex/gpt-6.3-astra', name: 'GPT-6.3 Astra · ChatGPT' }), 'GPT-6.3 Astra');

check('anthropic 路由去协议后缀', sourceProviderLabel(magpieAnth, { id: 'zcode/GLM-5.4', name: 'GLM-5.4 · ZCode' }), 'Magpie · ZCode');
check('anthropic 模型名', sourceModelName(magpieAnth, { id: 'zcode/GLM-5.4', name: 'GLM-5.4 · ZCode' }), 'GLM-5.4');

check('routing group 渠道名', sourceProviderLabel(magpie, { id: 'group/cheap-first', name: '便宜优先 · routing group' }), 'Magpie · 路由组');
check('routing group 模型名', sourceModelName(magpie, { id: 'group/cheap-first', name: '便宜优先 · routing group' }), '便宜优先');

check('Volcengine Ark 简写', sourceProviderLabel(magpie, { id: 'volcengine/glm-5.4', name: 'GLM-5.4 · Volcengine Ark' }), 'Magpie · Volcengine');
check('无上游尾巴兜底', sourceProviderLabel(magpie, { id: 'foo', name: 'Plain Model' }), 'Magpie');
check('无上游尾巴模型名', sourceModelName(magpie, { id: 'foo', name: 'Plain Model' }), 'Plain Model');

console.log('\n── 非 Magpie 路由保持零改动 ──');
check('Gemini 网页端 渠道名', sourceProviderLabel({ id: 'gemini-web', name: 'Gemini 网页端' }, { id: 'gemini-4-neon', name: 'Gemini Neon' }), 'Gemini 网页端');
check('Gemini 网页端 模型名', sourceModelName({ id: 'gemini-web', name: 'Gemini 网页端' }, { id: 'gemini-4-neon', name: 'Gemini Neon' }), 'Gemini Neon');
check('xdpool 倍率保留', sourceModelName({ id: 'xdpool', name: 'XD Pool' }, { id: 'deepseek-v4.1-flash', name: 'DeepSeek-V4.1-Flash · x0.5' }), 'DeepSeek-V4.1-Flash · x0.5');
check('OpenCode 白名单简写保留', sourceProviderLabel({ id: 'dsh-opencode-go', name: 'DSH OpenCode Go' }, { id: 'm1', name: 'M1' }), 'OpenCode');

console.log(`\n${failed === 0 ? '✅ 全部通过' : `❌ ${failed} 项失败`}`);
process.exitCode = failed === 0 ? 0 : 1;
