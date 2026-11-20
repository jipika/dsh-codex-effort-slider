#!/usr/bin/env node
/**
 * sameModel 回归用例（分组时「两条条目算不算同一个模型」）。
 *
 * 背景：光按显示名归一会漏合并——有的 provider 在 id 里带 vendor 前缀
 * （`xiaomi/mimo-v2.6-pro`，落盘于会话的 modelSelection），有的不带
 * （`mimo-v2.6-pro`，dsh-opencode-go 清单），两边 name 也各写各的。
 * 光按 id 归一又会误合并——同一上游的不同计费通道 id 相同但必须分行。
 *
 * 跑法：node test/same-model.mjs
 */
import { buildKeysSrc } from './extract.mjs';

const { sameModel, modelKey } = new Function(buildKeysSrc())();
const M = (id, name) => ({ id, name });

let failed = 0;
const merge = (a, b, note) => {
  const ok = sameModel(a, b) === true;
  if (!ok) failed += 1;
  console.log(`${ok ? '✅' : '❌'} 应合并：${a.name ?? a.id} / ${b.name ?? b.id}  ${note ?? ''}`);
};
const split = (a, b, note) => {
  const ok = sameModel(a, b) === false;
  if (!ok) failed += 1;
  console.log(`${ok ? '✅' : '❌'} 应分开：${a.name ?? a.id} / ${b.name ?? b.id}  ${note ?? ''}`);
};

console.log('── 应合并 ──');
// 用户报告的原始案例：XD Pool 侧 id 带 vendor 前缀、name 带 Xiaomi；OpenCode 侧都不带
merge(M('xiaomi/mimo-v2.6-pro', 'Xiaomi MiMo-V2.6-Pro'), M('mimo-v2.6-pro', 'MiMo-V2.6-Pro'), 'id 带 vendor 前缀');
// 同一模型的两个通道（这是要显示 +N 的正常情况）
merge(M('deepseek-v4.1-flash', 'Deepseek-V4.1-Flash · 免费'), M('deepseek-v4.1-flash', 'DeepSeek V4.1 Flash'), 'id 相同、name 带倍率尾巴');
// 同一模型，id 不同但名同
merge(M('kimi-k3-1', 'Kimi-K3'), M('kimi-k3', 'Kimi K3'), 'name 归一后相等');
// 大小写与分隔符差异
merge(M('glm-5.3', 'GLM-5.3'), M('glm-5.3', 'glm 5.3'));

console.log('\n── 应分开 ──');
// 关键反例：同一上游的两个计费通道，id 相同但必须分行（否则分不清扣哪个额度）
split(M('[福利]gemini-3.8-flash', '[福利]gemini-3.8-flash'), M('gemini-3.8-flash', 'gemini-3.8-flash'), '福利版 vs 裸名');
split(M('[满血F]gemini-4-argon', '[满血F]gemini-4-argon'), M('gemini-4-argon', 'gemini-4-argon'), '满血版 vs 裸名');
// 同系列不同档位
split(M('glm-5.3', 'GLM-5.3'), M('glm-5.3-flash', 'GLM-5.3-Flash'), '同系列不同档');
// 不同版本
split(M('mimo-v2.5-pro', 'MiMo V2.5 Pro'), M('mimo-v2.6-pro', 'MiMo-V2.6-Pro'), 'V2.5 vs V2.6');
split(M('deepseek-v3', 'DeepSeek-V3'), M('deepseek-v3.1-terminus', 'DeepSeek-V3.1-Terminus'));

console.log('\n── 边界 ──');
// 两边都没 name 时，靠 id 归一路径
merge(M('xiaomi/mimo-v2.6-pro', ''), M('mimo-v2.6-pro', ''), '双空 name 走 id');
// 修饰名 vs 修饰名且 id 相同：两边都带修饰，id 相等 → 按规则会合并（同一通道的两个写法）
const bothDecor = sameModel(M('x/y', '[福利]A'), M('x/y', '[福利]A'));
if (bothDecor) console.log('✅ 两边同修饰且同 id → 合并');
else { failed += 1; console.log('❌ 两边同修饰且同 id 应合并'); }
// modelKey 仍然有值（分组 key 用）
const k = modelKey(M('xiaomi/mimo-v2.6-pro', 'Xiaomi MiMo-V2.6-Pro'));
if (k !== '') console.log(`✅ modelKey 非空：${k}`);
else { failed += 1; console.log('❌ modelKey 为空'); }

console.log(`\n${failed === 0 ? '✅ 全部通过' : `❌ ${failed} 项失败`}`);
process.exitCode = failed === 0 ? 0 : 1;
