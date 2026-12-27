#!/usr/bin/env node
/**
 * 从 client.js 原样抽出档位过滤与默认档选择函数测试，不复制实现。
 * 同时验证 client.js 整体语法可解析（node --check 等价 vm.Script）。
 */
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { clientSrc, grabConst, grabFunction } from './extract.mjs';

// 1. 语法可编译（不执行 window / DOM）
assert.doesNotThrow(() => new vm.Script(clientSrc, { filename: 'client.js' }), 'client.js 语法必须合法');

// 2. 抽取生产纯函数执行
const src = [
  grabConst('EFFORT_ORDER'),
  grabFunction('effortRank'),
  grabFunction('normalizeEffortSetting'),
  grabFunction('normalizeDefaultSetting'),
  grabFunction('filterEffortsByCeiling'),
  grabFunction('topVisibleEffort'),
  grabFunction('preferredEffortForModel'),
  grabFunction('normalizeOverrideMax'),
  grabFunction('normalizeOverrideDefault'),
  grabFunction('normalizeModelOverrides'),
  grabFunction('resolveEffectiveEffortPrefs'),
  grabFunction('EFFORT_SETTINGS_DEFAULT_FALLBACK'),
  'return { EFFORT_ORDER, effortRank, normalizeEffortSetting, normalizeDefaultSetting, filterEffortsByCeiling, topVisibleEffort, preferredEffortForModel, normalizeOverrideMax, normalizeOverrideDefault, normalizeModelOverrides, resolveEffectiveEffortPrefs };',
].join('\n');
const api = new Function(src)();

const ids = list => list.map(item => item.id);
const effortsOf = arr => arr.map(id => ({ id, name: id }));

// filterEffortsByCeiling
assert.deepEqual(ids(api.filterEffortsByCeiling(effortsOf(['low', 'high', 'max']), 'ultra')), ['low', 'high', 'max']);
assert.deepEqual(ids(api.filterEffortsByCeiling(effortsOf(['low', 'medium', 'high', 'max']), 'high')), ['low', 'medium', 'high']);
assert.deepEqual(ids(api.filterEffortsByCeiling(effortsOf(['low', 'high', 'max']), 'medium')), ['low']);
assert.deepEqual(ids(api.filterEffortsByCeiling(effortsOf(['low', 'high', 'max']), 'off')), []);
assert.deepEqual(ids(api.filterEffortsByCeiling(effortsOf(['off', 'low', 'high']), 'off')), ['off']);
// 未知/非标准档位 id：不误杀
assert.deepEqual(ids(api.filterEffortsByCeiling(effortsOf(['turbo', 'high']), 'high')), ['high']);
assert.deepEqual(ids(api.filterEffortsByCeiling(effortsOf(['turbo', 'max']), 'high')), []);

// topVisibleEffort：上限过滤后最右端即为最高档特效触发档；单档/空档不触发
assert.equal(api.topVisibleEffort(api.filterEffortsByCeiling(effortsOf(['low', 'medium', 'high', 'xhigh']), 'high'))?.id, 'high');
assert.equal(api.topVisibleEffort(api.filterEffortsByCeiling(effortsOf(['low', 'medium', 'high', 'xhigh']), 'ultra'))?.id, 'xhigh');
assert.equal(api.topVisibleEffort(api.filterEffortsByCeiling(effortsOf(['low', 'medium', 'high']), 'low')), undefined);
assert.equal(api.topVisibleEffort([]), undefined);

// preferredEffortForModel
const dsModel = { id: 'ds', reasoning: { efforts: effortsOf(['low', 'high', 'max']), defaultEffort: 'high' } };
const gptModel = { id: 'gpt', reasoning: { efforts: effortsOf(['off', 'low', 'medium', 'high', 'xhigh', 'max']), defaultEffort: 'medium' } };

assert.equal(api.preferredEffortForModel(dsModel, 'high', 'ultra'), 'high');
assert.equal(api.preferredEffortForModel(dsModel, 'medium', 'ultra'), 'low', '模型无 medium 时回落到低于 medium 的最高档 low');
assert.equal(api.preferredEffortForModel(dsModel, 'low', 'ultra'), 'low');
assert.equal(api.preferredEffortForModel(dsModel, 'model', 'high'), 'high');
assert.equal(api.preferredEffortForModel(dsModel, 'model', 'medium'), 'low', '模型默认 high 超上限 medium 时回落到上限内低档 low');
assert.equal(api.preferredEffortForModel(gptModel, 'high', 'medium'), 'medium', '默认档 high 被上限 medium 截到 medium');
assert.equal(api.preferredEffortForModel(gptModel, 'model', 'ultra'), 'medium');
assert.equal(api.preferredEffortForModel({ id: 'x', reasoning: { efforts: effortsOf(['off', 'low']) } }, 'model', 'ultra'), 'low', '模型没声明默认档时取过滤后最高档');
assert.equal(api.preferredEffortForModel(dsModel, 'model', 'off'), undefined, '过滤后为空不返回模型不支持的档位');

// normalize helpers
assert.equal(api.normalizeEffortSetting('bogus', 'ultra'), 'ultra');
assert.equal(api.normalizeDefaultSetting('bogus'), 'model');
assert.equal(api.normalizeDefaultSetting('model'), 'model');

// modelOverrides 归一化与按模型生效解析
const rawOv = {
  'p/m1': { maxEffort: 'max', defaultEffort: 'low' },
  'p/m2': { maxEffort: 'inherit', defaultEffort: 'inherit' }, // 全 inherit 应被省略
  badNoSlash: { maxEffort: 'high' },
};
const normOv = api.normalizeModelOverrides(rawOv);
assert.deepEqual(Object.keys(normOv), ['p/m1']);
const prefs = { defaultEffort: 'medium', maxEffort: 'high', subagentMaxEffort: 'low', modelOverrides: normOv };
assert.deepEqual(api.resolveEffectiveEffortPrefs(prefs, 'p', 'm1', false), { defaultEffort: 'low', maxEffort: 'max' });
assert.deepEqual(api.resolveEffectiveEffortPrefs(prefs, 'p', 'm2', false), { defaultEffort: 'medium', maxEffort: 'high' });
assert.deepEqual(api.resolveEffectiveEffortPrefs(prefs, 'p', 'm1', true), { defaultEffort: 'model', maxEffort: 'low' });

console.log('✅ client-effort-prefs: 语法编译、按模型覆盖与档位回落全部通过');
