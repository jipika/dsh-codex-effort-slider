#!/usr/bin/env node
/** 大系列相邻排序：直接执行 client.js 的识别函数及实际合并/排序代码。 */
import assert from 'node:assert/strict';
import { clientSrc, grabFunction, buildKeysSrc } from './extract.mjs';

const familyKey = new Function(`${grabFunction('familyKey')}\nreturn familyKey;`)();
const { modelKey } = new Function(buildKeysSrc())();
let checks = 0;
function expect(name, want) {
  assert.equal(familyKey(modelKey({ name })), want, name || '空名称');
  checks += 1;
}

for (const name of ['GPT-6.1 Sol', 'GPT-6.1 Terra', 'GPT-6 Luna', 'GPT-5.4-Mini', 'GPT-OSS-120B', 'ChatGPT-6', 'OpenAI/GPT-6.1 Sol', 'OpenAI GPT-6.1 Sol', '[福利]GPT-6.1 Sol']) expect(name, 'gpt');
for (const name of ['Claude Opus 5.5', 'Claude-Sonnet-5', 'Anthropic/Claude-Haiku-4.5', 'Anthropic Claude Opus 5.5']) expect(name, 'claude');
for (const name of ['Gemini-4-Argon', '[满血F]Gemini-4-Argon', '【福利】Gemini-3.8-Flash', 'Google Gemini-3.8-Flash']) expect(name, 'gemini');
for (const name of ['DeepSeek-V3', 'DeepSeek-V3.1-Terminus', 'DeepSeek-V4-Pro', 'DeepSeek V4.1 Flash · 免费']) expect(name, 'deepseek');
for (const name of ['Qwen3.8-Max', 'Qwen3.8-Flash', 'Qwen3-Coder', 'Qwen/Qwen3.8-Max']) expect(name, 'qwen');
for (const name of ['Kimi-K3', 'Kimi-K3.1-Pro', 'Kimi-K2.7-Code']) expect(name, 'kimi');
for (const name of ['GLM-5', 'GLM-5.2', 'GLM-5.3-Flash']) expect(name, 'glm');
for (const name of ['grok-4.6', 'grok-4.7']) expect(name, 'grok');
for (const name of ['MiniMax-M2', 'MiniMax-M3']) expect(name, 'minimax');
for (const name of ['Xiaomi MiMo-V2.6-Pro', 'MiMo-V2.5-Pro', 'xiaomi/mimo-v2.6-pro']) expect(name, 'mimo');
for (const name of ['Seed-Evolving', 'Seed-2.0']) expect(name, 'seed');
for (const name of ['Hy3', 'Hy4 Preview', 'Hunyuan-Turbo']) expect(name, 'hunyuan');
for (const name of ['Inception: Mercury 3', 'Mercury-2']) expect(name, 'mercury');
for (const name of ['SWE-2', 'SWE-1.5']) expect(name, 'swe');
for (const name of ['NewModel-V2-Pro', 'NewModel-V3']) expect(name, 'newmodel');
for (const name of ['flash', 'pro', 'X-Chat', 'X-Free', 'Unknown', '']) expect(name, modelKey({ name }));

// 从生产 Selector 原样抽取整个“跨供应商合并 + 大系列排序”代码，避免测试复制排序。
const start = clientSrc.indexOf('      const mergedGroups = [];');
const end = clientSrc.indexOf('      const mergedVisible =', start);
assert.ok(start >= 0 && end > start, '找不到生产合并/排序代码');
const mergeAndSort = new Function('filteredGroups', 'grouping', [
  ...['nameKeyOf', 'idKeyOf', 'modelKey', 'hasDecoratedName', 'sameModel', 'baseModelName', 'familyKey'].map(grabFunction),
  clientSrc.slice(start, end),
  'return mergedGroups;',
].join('\n'));
const model = (id, name = id) => ({ id, name });
const providers = [
  { id: 'first', models: [model('kimi-k3'), model('gpt-6.1-sol', 'GPT-6.1 Sol'), model('grok-4.6'), model('deepseek-v3'), model('claude-opus-5.5'), model('unknown-a'), model('qwen3.8-max')] },
  { id: 'second', models: [model('gpt-6.1-terra', 'GPT-6.1 Terra'), model('deepseek-v4.1-flash'), model('kimi-k3.1-pro'), model('gpt-5.4-mini'), model('claude-sonnet-5'), model('qwen3.8-flash'), model('[福利]gpt-6.1-sol', '[福利]GPT-6.1 Sol'), model('gpt-6.1-sol', 'GPT-6.1 Sol · x0.5'), model('unknown-b')] },
];
const before = JSON.stringify(providers);
const sorted = mergeAndSort(providers, 'model');
assert.deepEqual(sorted.map(entry => entry.name), [
  'kimi-k3', 'kimi-k3.1-pro',
  'GPT-6.1 Sol', 'GPT-6.1 Terra', 'gpt-5.4-mini', '[福利]GPT-6.1 Sol',
  'grok-4.6',
  'deepseek-v3', 'deepseek-v4.1-flash',
  'claude-opus-5.5', 'claude-sonnet-5',
  'unknown-a',
  'qwen3.8-max', 'qwen3.8-flash',
  'unknown-b',
], '同系列连续，系列首次出现序与系列内原顺序保持稳定');
assert.equal(sorted.find(entry => entry.name === 'GPT-6.1 Sol').sources.length, 2, '同型号的供应商来源照常合并');
assert.equal(sorted.find(entry => entry.name === '[福利]GPT-6.1 Sol').sources.length, 1, '福利版独立成行');
assert.equal(JSON.stringify(providers), before, '不改输入目录和来源顺序');
assert.deepEqual(mergeAndSort([], 'model'), [], '空目录');
assert.deepEqual(mergeAndSort(providers, 'provider'), [], '供应商分类不走模型系列排序');
checks += 6;
console.log(`✅ 大系列识别与实际列表排序：${checks} 项通过`);
