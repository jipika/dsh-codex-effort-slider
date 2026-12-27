#!/usr/bin/env node
/**
 * Host half（index.js）推理强度策略测试：
 *  - Config schema 与 .volatile() 元数据（缺 volatile 时 SettingsForms 不会收进配置表单）
 *  - clampEffort 边界
 *  - resolvePolicyEffort：默认档回落、最高档上限、模型自身默认高于上限时不能省略档位、
 *    已手动选档的用户不被默认值覆盖、未知目录时不乱塞不支持的档位
 *  - apply() 事件链路模拟：agent/created 应用默认档、用户手动 select 不被抢回、
 *    agent/inbox/claimed 同步把超限档位压回上限（赶在 model.current() 冻结之前）
 */
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

// 离线直跑本测试时，仓库父目录没有 node_modules；运行时由 desktop profile 解析。
// 用 module.registerHooks 把 schemastery 解析到本机已安装的副本，不改动插件自身 import。
const profileRequire = createRequire(join(homedir(), '.dsh', 'profiles', 'desktop', 'package.json'));
try {
  const schemaEntry = profileRequire.resolve('@deepseek-ai/schemastery');
  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === '@deepseek-ai/schemastery') {
        return { url: pathToFileURL(schemaEntry).href, shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
  });
} catch { /* 若 profile 不可达则由下方动态 import 自然报错 */ }

const {
  Config,
  EFFORT_ORDER,
  clampEffort,
  normalizeModelReasoning,
  readConfigValue,
  resolvePolicyEffort,
  resolveEffectiveEffortConfig,
  apply,
} = await import('../index.js');

const wrap = value => ({ get: () => value, set: v => { value = v; } });

// 1. Config schema：三个字段都有默认值、均可 volatile 解析、元数据带 volatile
const defaults = Config({});
assert.equal(readConfigValue(defaults.defaultEffort), 'model');
assert.equal(readConfigValue(defaults.maxEffort), 'ultra');
assert.equal(readConfigValue(defaults.subagentMaxEffort), 'ultra');
assert.equal(typeof defaults.defaultEffort.get, 'function', 'volatile 字段应解析为带 .get() 的引用');
const json = Config.toJSON();
for (const key of ['defaultEffort', 'maxEffort', 'subagentMaxEffort']) {
  const refId = json.dict ? json.dict[key] : json.refs[json.uid].dict[key];
  const node = typeof refId === 'number' ? json.refs[refId] : (json.dict[key] || {});
  assert.equal(node.meta?.volatile, true, `${key} 必须声明 .volatile()，否则设置服务不投影`);
}

// 2. clampEffort
assert.equal(clampEffort(['low', 'high', 'max'], 'high'), 'high');
assert.equal(clampEffort(['low', 'medium', 'high', 'max'], 'medium'), 'medium');
assert.equal(clampEffort(['low', 'high', 'max'], 'medium'), 'low', '模型无 medium 时回落到不超过上限的 high? 应为 low');
assert.equal(clampEffort(['low', 'high', 'max'], 'off'), undefined);
assert.equal(clampEffort(['off', 'low', 'high', 'max'], 'off'), 'off');
assert.equal(clampEffort(['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max', 'ultra'], 'ultra'), 'ultra');

// 3. resolvePolicyEffort
const full = ['off', 'low', 'medium', 'high', 'xhigh', 'max', 'ultra'].map(id => id);
const dsLike = ['low', 'high', 'max'];

// 3.1 默认档 high、上限 max：新会话从 max 被拉到 high
let r = resolvePolicyEffort({ currentEffort: 'max', applyDefault: true, defaultEffort: 'high', ceiling: 'ultra', info: { efforts: full, defaultEffort: 'high' } });
assert.equal(r.effort, 'high');
assert.equal(r.changed, true);

// 3.2 默认档 high，但模型只有 low/high/max -> 精确命中 high
r = resolvePolicyEffort({ currentEffort: 'max', applyDefault: true, defaultEffort: 'high', ceiling: 'ultra', info: { efforts: dsLike, defaultEffort: 'high' } });
assert.equal(r.effort, 'high');

// 3.3 默认档 medium，但模型只有 low/high/max -> 回落到 medium 以下最近的 low
r = resolvePolicyEffort({ currentEffort: undefined, applyDefault: true, defaultEffort: 'medium', ceiling: 'ultra', info: { efforts: dsLike, defaultEffort: 'high' } });
assert.equal(r.effort, 'low', 'medium 不在目录时不能落到高于 medium 的 high');

// 3.4 默认档 high 但上限 medium：被上限截断到 medium（若目录无 medium 则回落 low）
r = resolvePolicyEffort({ currentEffort: 'max', applyDefault: true, defaultEffort: 'high', ceiling: 'medium', info: { efforts: dsLike, defaultEffort: 'high' } });
assert.equal(r.effort, 'low');

// 3.5 follow model ('model')：模型默认 max 但用户上限 high -> 必须显式写 high，不能省略（省略会被 provider 解析成 max）
r = resolvePolicyEffort({ currentEffort: 'max', applyDefault: true, defaultEffort: 'model', ceiling: 'high', info: { efforts: dsLike, defaultEffort: 'max' } });
assert.equal(r.effort, 'high');
assert.equal(r.changed, true);

// 3.6 follow model ('model')：模型默认 high 且不超过上限，当前已是 high -> 不动
r = resolvePolicyEffort({ currentEffort: 'high', applyDefault: true, defaultEffort: 'model', ceiling: 'ultra', info: { efforts: dsLike, defaultEffort: 'high' } });
assert.equal(r.changed, false);

// 3.7 用户手动选过档位（applyDefault=false）时，即使用户选的比配置的默认档低，也绝不覆盖；只压上限
r = resolvePolicyEffort({ currentEffort: 'low', applyDefault: false, defaultEffort: 'max', ceiling: 'high', info: { efforts: dsLike, defaultEffort: 'high' } });
assert.equal(r.changed, false, '用户选了 low 不应被默认 max 抬上去');
r = resolvePolicyEffort({ currentEffort: 'max', applyDefault: false, defaultEffort: 'model', ceiling: 'high', info: { efforts: dsLike, defaultEffort: 'high' } });
assert.equal(r.effort, 'high');
assert.equal(r.changed, true);

// 3.8 目录未知：保持当前值不动，不乱写可能不支持的档位
r = resolvePolicyEffort({ currentEffort: 'max', applyDefault: true, defaultEffort: 'medium', ceiling: 'high', info: undefined });
assert.equal(r.changed, false, '目录未缓存时不应猜一个模型可能不支持的档位');

// 3.9 非推理模型（efforts 为空）：不动
r = resolvePolicyEffort({ currentEffort: 'max', applyDefault: true, defaultEffort: 'high', ceiling: 'high', info: { efforts: [] } });
assert.equal(r.changed, false);

// 3.10 会话残留 ultra 档而模型只支持 low/high/max：映射回默认档
r = resolvePolicyEffort({ currentEffort: 'ultra', applyDefault: false, defaultEffort: 'model', ceiling: 'ultra', info: { efforts: dsLike, defaultEffort: 'high' } });
assert.equal(r.effort, 'high');

// 4. normalizeModelReasoning 兼容不同字段名
assert.deepEqual(normalizeModelReasoning({ reasoningEfforts: ['low', 'high'], defaultReasoningEffort: 'high' }), { efforts: ['low', 'high'], defaultEffort: 'high' });
assert.deepEqual(normalizeModelReasoning({ reasoning: { efforts: [{ id: 'low' }, { id: 'max' }], defaultEffort: 'max' } }), { efforts: ['low', 'max'], defaultEffort: 'max' });
assert.equal(normalizeModelReasoning({ id: 'no-reasoning' }), undefined);

// 5. apply() 事件模拟：用户显式选择后不被默认档覆盖；超上限在 inbox/claimed 压回
const handlers = new Map();
const llm = {
  listProviders: () => [{ id: 'p' }],
  listModels: async () => [{ id: 'm', reasoningEfforts: dsLike, defaultReasoningEffort: 'high' }],
  resolveModelInfo: async () => ({ reasoning: { efforts: dsLike.map(id => ({ id, name: id })), defaultEffort: 'high' } }),
};
const cfgState = { defaultEffort: 'high', maxEffort: 'high', subagentMaxEffort: 'low' };
const settingsMock = { configure: () => () => {} };
const fakeCtx = {
  logger: { warn() {}, debug() {} },
  get(key) { return key === 'llm' ? llm : undefined; },
  on(event, fn) {
    if (!handlers.has(event)) handlers.set(event, []);
    handlers.get(event).push(fn);
    return () => {};
  },
  effect(fn) { const dispose = fn(); return typeof dispose === 'function' ? dispose : undefined; },
  inject(names, fn) {
    const services = {};
    if (names.includes('settings')) services.settings = settingsMock;
    fn({ effect: (f) => { const d = f(); return typeof d === 'function' ? d : undefined; }, settings: services.settings });
  },
};
apply(fakeCtx, {
  defaultEffort: wrap(cfgState.defaultEffort),
  maxEffort: wrap(cfgState.maxEffort),
  subagentMaxEffort: wrap(cfgState.subagentMaxEffort),
});

// 造一个模拟 agent：model.select 触发 session/event（与真实 SessionStore 同步分发一致）
function makeAgent(id, origin = 'root', initialEffort = 'max') {
  let selection = { provider: 'p', model: 'm', reasoningEffort: initialEffort };
  const listeners = handlers.get('session/event') || [];
  const session = {
    id,
    header: { origin },
    requestHeader: () => undefined,
  };
  return {
    id, session,
    model: {
      current: () => ({ ...selection }),
      select(next) {
        const prevEffort = selection.reasoningEffort;
        selection = { ...next };
        const event = { type: 'model/selection', data: next };
        for (const fn of listeners) fn(session, event, prevEffort);
      },
    },
  };
}

const emit = (name, payload) => Promise.all((handlers.get(name) || []).map(fn => fn(payload)));

// 等预热的 500ms setTimeout 或手动触发 created（created 自己会 await ensureCached）
await new Promise(resolve => setTimeout(resolve, 50));
const a1 = makeAgent('s1', 'root', 'max');
await emit('agent/created', { agent: a1, source: 'startup' });
assert.equal(a1.model.current().reasoningEffort, 'high', 'agent/created 应把新会话 max 改成默认档 high');

// 用户在滑块里把档位改到 low：触发 session/event -> 被标记 userSelected，不被默认档改回 high
a1.model.select({ provider: 'p', model: 'm', reasoningEffort: 'low' });
for (const fn of handlers.get('agent/inbox/claimed') || []) fn({ agent: a1, message: { id: 'msg1' }, turn: 1 });
assert.equal(a1.model.current().reasoningEffort, 'low', '用户手动选的 low 必须保留');

// 用户尝试选 max（或外部 RPC 传 max）：上限是 high，在 inbox/claimed（冻结前）压回 high
a1.model.select({ provider: 'p', model: 'm', reasoningEffort: 'max' });
for (const fn of handlers.get('agent/inbox/claimed') || []) fn({ agent: a1, message: { id: 'msg2' }, turn: 2 });
assert.equal(a1.model.current().reasoningEffort, 'high', '超过上限的 max 必须在冻结前压回 high');

// 子代理使用 subagentMaxEffort（low）
const c1 = makeAgent('c1', 'subagent', 'max');
await emit('agent/created', { agent: c1, source: 'startup' });
assert.equal(c1.model.current().reasoningEffort, 'low', '子代理 max 应按子代理上限压回 low');

console.log('✅ effort-policy: host 配置 schema、档位解析与事件链路全部通过');

// 6. 按模型覆盖（modelOverrides）
assert.equal(defaults.modelOverrides.get && JSON.stringify(readConfigValue(defaults.modelOverrides)), '{}');
const ovParsed = Config({ modelOverrides: { 'p/ds': { maxEffort: 'max', defaultEffort: 'high' } } });
assert.deepEqual(readConfigValue(ovParsed.modelOverrides)['p/ds'], { maxEffort: 'max', defaultEffort: 'high' });

const globalPolicy = { defaultEffort: 'model', maxEffort: 'high', subagentMaxEffort: 'medium' };
const overrides = {
  'p/a': { maxEffort: 'max', defaultEffort: 'low' },          // A 单独放宽到 max、默认 low（突破全局 high 上限）
  'p/b': { maxEffort: 'inherit', defaultEffort: 'low' },      // B 只设默认 low，上限继承全局 high
  'p/c': { maxEffort: 'medium', defaultEffort: 'inherit' },   // C 只设上限 medium，默认继承全局 model
};

// A：模型自己的上限优先于全局上限
let eff = resolveEffectiveEffortConfig(globalPolicy, overrides, 'p', 'a', false);
assert.deepEqual(eff, { defaultEffort: 'low', maxEffort: 'max' });
// B：只覆盖默认档，上限继承全局 high
eff = resolveEffectiveEffortConfig(globalPolicy, overrides, 'p', 'b', false);
assert.deepEqual(eff, { defaultEffort: 'low', maxEffort: 'high' });
// C：只覆盖上限，默认继承全局 model
eff = resolveEffectiveEffortConfig(globalPolicy, overrides, 'p', 'c', false);
assert.deepEqual(eff, { defaultEffort: 'model', maxEffort: 'medium' });
// D（未配置）：完全走全局
eff = resolveEffectiveEffortConfig(globalPolicy, overrides, 'p', 'd', false);
assert.deepEqual(eff, { defaultEffort: 'model', maxEffort: 'high' });
// 子代理：不受主会话按模型上限影响，仍走 subagentMaxEffort
eff = resolveEffectiveEffortConfig(globalPolicy, overrides, 'p', 'a', true);
assert.deepEqual(eff, { defaultEffort: 'model', maxEffort: 'medium' });

console.log('✅ modelOverrides: 优先级与 inherit 继承规则全部通过');
