#!/usr/bin/env node
/**
 * modelKey 回归用例（模型分类去重的合并键）。
 *
 * 直接从 client.js 抽出生产实现来跑，不复制逻辑——复制会漂移。
 * 跑法：node test/model-key.mjs
 *
 * 背景：模型分类要把「同一模型的不同路由」合并成一行。判断依据是显示名而不是
 * id，因为同一模型在不同 provider 下的 id 写法差异是常态（kimi-k3-1 vs kimi-k3）。
 * 本文件锁住三类行为：
 *   A. 应当合并 —— 分隔符差异、版本点号缺失、大小写、带倍率尾巴
 *   B. 不应合并 —— 括号限定词、Free 后缀、中文方括号前缀、不同版本号
 *   C. 边界 —— name 缺失时回落 id
 */
import { buildKeysSrc } from './extract.mjs';

const { modelKey, sameModel } = new Function(buildKeysSrc())();
const key = (name, id) => modelKey({ name, id });

let failed = 0;
const same = (label, a, b) => {
  const ka = key(...a), kb = key(...b);
  const ok = ka === kb;
  if (!ok) failed += 1;
  console.log(`${ok ? '✅' : '❌'} 合并：${label}  [${ka}] vs [${kb}]`);
};
const differ = (label, a, b) => {
  const ka = key(...a), kb = key(...b);
  const ok = ka !== kb;
  if (!ok) failed += 1;
  console.log(`${ok ? '✅' : '❌'} 分开：${label}  [${ka}] vs [${kb}]`);
};

console.log('── A. 应当合并 ──');
// 用户报告的原始案例：V41（llm-deepseek 配置写法）与 V4.1（xdpool 运行时写法）
same('V41-Flash 与 V4.1 Flash', ['DeepSeek-V41-Flash'], ['DeepSeek V4.1 Flash']);
same('V41 带倍率尾巴', ['DeepSeek-V41-Flash · x0.5'], ['DeepSeek V4.1 Flash · 免费']);
same('V4 Flash 空格 vs 连字符', ['DeepSeek V4 Flash'], ['DeepSeek-V4-Flash']);
same('GLM 空格 vs 连字符', ['GLM 5.3'], ['GLM-5.3']);
same('Kimi 空格 vs 连字符', ['Kimi K3'], ['Kimi-K3']);
same('大小写差异', ['Hy4 preview'], ['Hy4 Preview']);
same('MiniMax 连字符', ['MiniMax-M3'], ['MiniMax M3']);
same('Qwen 版本空格', ['Qwen3.5 Plus'], ['Qwen 3.5 Plus']);
same('GPT OSS 连字符', ['GPT-OSS-120B'], ['GPT OSS 120B']);

console.log('\n── B. 不应合并 ──');
// 括号限定词是不同通道/计费，合并会误导
differ('括号限定词 (ClinePass)', ['DeepSeek V4 Flash (ClinePass)'], ['DeepSeek V4 Flash']);
differ('括号限定词 (LLM7)', ['DeepSeek V4 Flash (LLM7)'], ['DeepSeek V4 Flash']);
differ('Free 后缀', ['DeepSeek V4 Flash Free'], ['DeepSeek V4 Flash']);
differ('中文方括号福利版', ['[福利]gemini-3.8-flash'], ['gemini-3.8-flash']);
differ('中文方括号满血版', ['[满血F]gemini-4-argon'], ['gemini-4-argon']);
differ('V4 Flash 与 V4.1 Flash 是不同模型', ['DeepSeek V4 Flash'], ['DeepSeek V4.1 Flash']);
differ('Prime 变体', ['Qwen3.8-Max'], ['Qwen3.8-Max-Prime']);
differ('Flash 与 Pro', ['GLM-5.3-Flash'], ['GLM-5.3']);
differ('版本号不同', ['DeepSeek-V3'], ['DeepSeek-V3.1-Terminus']);
differ('grok 4.6 与 4.7', ['grok-4.6'], ['grok-4.7']);

console.log('\n── C. 边界 ──');
// name 缺失时才回落 id；此时不能把 id 当显示名走名称归一（斜杠会留下）
const noName = modelKey({ id: 'Qwen/Qwen3.8-Max' });
if (noName === 'qwen38max') console.log(`✅ 回落 id 尾段：${noName}`);
else { failed += 1; console.log(`❌ 回落 id 尾段：期望 qwen38max，实际 ${noName}`); }
differ('name 缺失时不同 id 不误并', [''], ['kimi-k3'], ['kimi-k3-1']);

console.log(`\n${failed === 0 ? '✅ 全部通过' : `❌ ${failed} 项失败`}`);
process.exitCode = failed === 0 ? 0 : 1;
