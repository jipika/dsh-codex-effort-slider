#!/usr/bin/env node
/**
 * 离线端到端验证（不碰用户正在运行的 DSH 窗口）：
 * 用本机 Playwright + 独立 headless Chromium 加载真实 React 18 与插件 client.js，
 * 模拟 ctx（slots / locale / configForms / modelDirectories）：
 *   1. 渲染「推理强度」settings.section 面板，截图并点击下拉修改最高档/默认档；
 *   2. 验证 host 模式写入 configForms.set；
 *   3. 验证旧 host（无命名空间）模式下写入 localStorage 且选择器立即生效；
 *   4. 挂载 Selector，验证超上限档位显示、滑块 aria-valuemax、新会话默认档自动同步。
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire('/Volumes/mac/CodeLibrary/DSH/deepseek/bing-rewards-script/node_modules/playwright/index.js');
const { chromium } = require('playwright');
const here = dirname(fileURLToPath(import.meta.url));
const pluginDir = join(here, '..');
const nmDir = '/Users/lixiongwei/.dsh/local-plugins/dsh-commandcode-go/node_modules';
const reactSrc = readFileSync(join(nmDir, 'react/umd/react.production.min.js'), 'utf8');
const reactDomSrc = readFileSync(join(nmDir, 'react-dom/umd/react-dom.production.min.js'), 'utf8');
const clientSrc = readFileSync(join(pluginDir, 'client.js'), 'utf8');

import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
const cacheRoot = join(homedir(), 'Library', 'Caches', 'ms-playwright');
const candidates = [
  'chromium_headless_shell-1228/chrome-headless-shell-mac-arm64/chrome-headless-shell',
  'chromium_headless_shell-1223/chrome-headless-shell-mac-arm64/chrome-headless-shell',
].map(rel => join(cacheRoot, rel)).filter(p => existsSync(p));
const browser = await chromium.launch({ headless: true, ...(candidates[0] ? { executablePath: candidates[0] } : {}) });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 800 } });
  const pageErrors = [];
  page.on('pageerror', err => pageErrors.push(err.stack || err.message));
  page.on('console', msg => { if (msg.type() === 'error') console.error("PAGE CONSOLE ERROR:", msg.text()); });
  await page.route('http://local.test/**', route => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><body></body></html>' }));
  await page.goto('http://local.test/test');
  await page.addScriptTag({ content: reactSrc });
  await page.addScriptTag({ content: reactDomSrc });

  // 注入测试 harness：React root 挂载，ctx 与 slots / form / directory 全部可控
  await page.evaluate(code => {
    const React = window.React;
    function MockMenu({ open, items = [], onSelect, selectedId, anchor, search }) {
      if (!open) return React.createElement('div', { className: 'mock-menu-wrap' }, anchor);
      const shown = items.filter(it => it.type === 'label' || !search || String(typeof it.label === 'string' ? it.label : '').toLowerCase().includes(search.value.toLowerCase()));
      return React.createElement('div', { className: 'mock-menu-wrap' },
        anchor,
        React.createElement('div', { role: 'menu', style: { position: 'fixed', zIndex: 9999, background: '#fff', border: '1px solid #ccc', padding: 4, borderRadius: 8 } },
          search ? React.createElement('input', {
            type: 'text', placeholder: search.label, 'aria-label': search.label,
            value: search.value, onChange: e => search.onChange(e.target.value), style: { display: 'block', margin: 4, padding: 4 }
          }) : null,
          ...shown.map(item => item.type === 'label'
            ? React.createElement('div', { key: item.id, 'data-menu-label': item.id, style: { fontSize: 11, color: '#888', padding: '4px 12px' } }, item.text)
            : React.createElement('button', {
                key: item.id, type: 'button', role: 'menuitemradio', 'aria-checked': item.id === selectedId,
                'data-menu-id': item.id,
                onClick: () => onSelect && onSelect(item.id),
                style: { display: 'block', padding: '4px 12px', border: 0, background: 'transparent', cursor: 'pointer', textAlign: 'left' }
              }, item.label))));
    }
    window.__mockPrim = {
      Menu: MockMenu,
      IconSlidersTwoOutlineMedium: ({ size = 16 }) => React.createElement('svg', { width: size, height: size }),
      IconChevronDownOutlineRegular: ({ size = 14 }) => React.createElement('svg', { width: size, height: size })
    };
    window.__slots = { section: null, icon: null, seat: null, generalItem: null };
    window.__zh = null;
    window.__formState = { status: 'ready', value: { defaultEffort: 'model', maxEffort: 'ultra', subagentMaxEffort: 'ultra' }, writable: true };
    window.__formSubs = new Set();
    window.__fakeForm = {
      getSnapshot: () => window.__formState,
      subscribe(fn) { window.__formSubs.add(fn); return () => window.__formSubs.delete(fn); },
      set(field, value) {
        window.__test.formSets.push([field, value]);
        window.__formState = { ...window.__formState, value: { ...window.__formState.value, [field]: value } };
        for (const fn of window.__formSubs) fn();
        return Promise.resolve(true);
      },
      mutate(ops) {
        let v = { ...window.__formState.value };
        for (const op of ops) { if (op.op === 'set') v[op.path[0]] = op.value; }
        window.__formState = { ...window.__formState, value: v };
        for (const fn of window.__formSubs) fn();
        return Promise.resolve(true);
      }
    };
    const efforts = ids => ids.map(id => ({ id, name: id.charAt(0).toUpperCase() + id.slice(1) }));
    window.__dirState = {
      current: { provider: 'p1', model: 'm-full', reasoningEffort: 'max' },
      pending: null,
      groups: [{ id: 'p1', name: 'TestProvider', models: [
        { id: 'm-full', name: 'Kimi K3.2 Flash', reasoning: { efforts: efforts(['low', 'medium', 'high', 'xhigh', 'max']), defaultEffort: 'max' } },
        { id: 'm-ds', name: 'DeepSeek V4.1 Flash', reasoning: { efforts: efforts(['low', 'high', 'max']), defaultEffort: 'high' } }
      ] }],
      status: 'ready', error: null
    };
    window.__dirSubs = new Set();
    window.__fakeDir = {
      getSnapshot: () => window.__dirState,
      subscribe(fn) { window.__dirSubs.add(fn); return () => window.__dirSubs.delete(fn); }
    };
    window.__selectCalls = [];
    const fakeCtx = {
      get(key) { return this[key]; },
      slots: {
        inject(name, cb) {
          const prev = cb;
          return prev();
        },
        register(opts, component) {
          if (opts.name === 'settings.section') window.__slots.section = { opts, component };
          else if (opts.name === 'settings.section.icon') window.__slots.icon = { opts, component };
          else if (opts.name === 'conversation.input.model') window.__slots.seat = { opts, component };
          else if (opts.name === 'settings.general.item') window.__slots.generalItem = { opts, component };
          return () => {};
        }
      },
      remote: {
        $on() { return () => {}; },
        models: {
          catalog: () => Promise.resolve({ ok: true, value: { groups: window.__dirState.groups } })
        }
      },
      locale: {
        register(ns, dict) { if (!window.__zh) window.__zh = dict.zh; },
        bind() { return key => (window.__zh && window.__zh[key]) || key; }
      },
      configForms: {
        get() { return window.__fakeForm; }
      },
      modelDirectories: {
        directoryFor() {
          return {
            store: window.__fakeDir,
            load: () => Promise.resolve(),
            select: sel => {
              window.__selectCalls.push(sel);
              window.__dirState = { ...window.__dirState, current: sel };
              for (const fn of window.__dirSubs) fn();
              return Promise.resolve({ ok: true, value: undefined });
            }
          };
        }
      },
      sessions: { subagentAddress: () => undefined },
      connection: { rpc: null },
      effect(fn) { fn(); },
      inject(deps, fn) {
        const sub = { ...this, slots: this.slots, effect: f => { const d = f(); return typeof d === 'function' ? d : undefined; } };
        fn(sub);
      }
    };
    window.__test = { formSets: [] };
    const captured = [];
    window.__ModuleLoader__ = { load: entry => captured.push(entry) };
    (0, eval)(code);
    window.__pluginExports = captured[0].factory(spec => {
      if (spec === 'react') return window.React;
      if (spec === 'react-dom') return window.ReactDOM;
      if (spec === '@deepseek-ai/dsh-client-ui-primitives') return window.__mockPrim;
      throw new Error('unexpected require: ' + spec);
    });
    window.__pluginExports.apply(fakeCtx);

    window.__mount = (element) => {
      if (window.__root) window.__root.unmount();
      const container = document.getElementById('root') || (() => { const d = document.createElement('div'); d.id = 'root'; document.body.appendChild(d); return d; })();
      window.__root = ReactDOM.createRoot(container);
      window.__root.render(element);
    };
  }, clientSrc);

  const results = { assertions: [], screenshots: [] };
  const check = (cond, msg) => { if (!cond) throw new Error('断言失败: ' + msg); results.assertions.push('PASS: ' + msg); };

  // 默认 low：已使用、首条消息前手选、切回和重新挂载均不能写回默认值。
  const restored = await page.evaluate(() => {
    const original = window.__dirState;
    const seat = window.__slots.seat;
    const groups = structuredClone(original.groups);
    groups[0].models[0].reasoning.defaultEffort = 'low';
    const show = (sessionId, effort, mode) => {
      const current = { ...original.current, reasoningEffort: effort };
      const projection = mode === 'loading' ? undefined : {
        lastUsed: mode === 'unsent' ? null : current, next: current
      };
      window.__dirState = { ...original, current, groups };
      const element = React.createElement(seat.component, {
        ...seat.opts.inject(sessionId), sessionId, t: key => key,
        useProjection: key => key === 'modelSelection' ? projection : undefined
      });
      ReactDOM.flushSync(() => window.__root.render(element));
      return window.__dirState.current.reasoningEffort;
    };
    window.__mount(null);
    const values = [show('A', 'xhigh'), show('B', 'high', 'unsent'),
      show('A', 'xhigh', 'loading'), show('A', 'xhigh')];
    window.__mount(null);
    values.push(show('A', 'xhigh'));
    window.__mount(null);
    window.__dirState = original;
    return { values, writes: window.__selectCalls.splice(0) };
  });
  check(restored.writes.length === 0 && restored.values.join() === 'xhigh,high,xhigh,xhigh,xhigh',
    `切回、重挂载和未发送的会话保留手选档位，不发起选择请求：${JSON.stringify(restored)}`);

  // ── 场景 A：host 命名空间已就绪（重启后状态）──
  const t = key => key; // 先用英文占位测组件逻辑
  await page.evaluate(() => {
    const React = window.React;
    const Comp = window.__slots.section.component;
    const localeT = key => (window.__zh && window.__zh[key]) || key;
    window.__mount(React.createElement(Comp, { t: localeT }));
  });
  await page.waitForTimeout(100);
  await page.screenshot({ path: '/tmp/effort-panel-initial.png', fullPage: true });
  results.screenshots.push('/tmp/effort-panel-initial.png');

  const rowTitles = await page.locator('.dsh-codex-reasoning-effort-slider-panel-rowtitle').allTextContents();
  check(JSON.stringify(rowTitles) === JSON.stringify(['最高推理档位', '默认推理档位', '子代理最高推理档位', '选择模型', '最高推理档位', '默认推理档位']),
    `全局三行 + 按模型三行标题齐全：${rowTitles.join(' / ')}`);

  // 点击「最高推理档位」下拉，选 high
  await page.locator('.dsh-codex-reasoning-effort-slider-panel-selector').nth(0).click();
  await page.locator('[data-menu-id="high"]').click();
  await page.waitForTimeout(100);
  let formSets = await page.evaluate(() => window.__test.formSets.slice());
  // __test.formSets 在第二个 evaluate 中被覆盖丢失了吗？上面 __test 在第一次 evaluate 定义了 formSets，后面没清，应该还在
  check(formSets.some(([f, v]) => f === 'maxEffort' && v === 'high'), `host 模式下点选最高档写入 configForms.set：${JSON.stringify(formSets)}`);

  // 点击「默认推理档位」下拉，选 medium
  await page.locator('.dsh-codex-reasoning-effort-slider-panel-selector').nth(1).click();
  await page.locator('[data-menu-id="medium"]').click();
  await page.waitForTimeout(100);
  formSets = await page.evaluate(() => window.__test.formSets.slice());
  check(formSets.some(([f, v]) => f === 'defaultEffort' && v === 'medium'), 'host 模式下点选默认档写入 configForms.set(defaultEffort, medium)');

  // 设上限为 high 后，挂载 Selector（模型有 low/medium/high/xhigh/max，当前为 max）
  await page.evaluate(() => {
    const React = window.React;
    const Comp = window.__slots.seat.component;
    const localeT = key => (window.__zh && window.__zh[key]) || key;
    const seatInject = window.__slots.seat.opts.inject('session-1');
    window.__mount(React.createElement(Comp, {
      ...seatInject, t: localeT, locked: false, available: true,
      sessionId: 'session-1',
      useProjection: () => ({ lastUsed: null, next: null })
    }));
  });
  await page.waitForTimeout(250);
  const triggerText = await page.locator('.dsh-codex-reasoning-effort-slider-trigger').innerText();
  check(triggerText.includes('Medium'), `同时设默认 medium 和上限 high 时：触发器显示 Medium（默认档优先），实际=${triggerText}`);
  const triggerMidNotUltra = await page.locator('.dsh-codex-reasoning-effort-slider-trigger').evaluate(el => !el.classList.contains('ultra'));
  check(triggerMidNotUltra, '上限设为 high 但当前在非末档 Medium 时，不应带 ultra 最高档样式');

  // 改默认档为 model 后，已同步过的当前会话不被抢改（仍是 Medium）；
  // 另开一个全新 session-2（继承 max）验证「模型默认超上限 → 落到上限内 high」。
  await page.evaluate(() => { window.__fakeForm.set('defaultEffort', 'model'); });
  await page.waitForTimeout(250);
  const keptText = await page.locator('.dsh-codex-reasoning-effort-slider-trigger').innerText();
  check(keptText.includes('Medium'), `自动同步每个会话只执行一次，不反复抢改当前档位，实际=${keptText}`);

  await page.evaluate(() => {
    window.__dirState = { ...window.__dirState, current: { provider: 'p1', model: 'm-full', reasoningEffort: 'max' } };
    for (const fn of window.__dirSubs) fn();
    const React = window.React;
    const Comp = window.__slots.seat.component;
    const localeT = key => (window.__zh && window.__zh[key]) || key;
    const seatInject = window.__slots.seat.opts.inject('session-2');
    window.__mount(React.createElement(Comp, {
      ...seatInject, t: localeT, locked: false, available: true,
      sessionId: 'session-2', key: 'session-2',
      useProjection: () => ({ lastUsed: null, next: null })
    }));
  });
  await page.waitForTimeout(250);
  const triggerText2 = await page.locator('.dsh-codex-reasoning-effort-slider-trigger').innerText();
  check(triggerText2.includes('High'), `全新会话默认档跟随模型（默认 max）且上限 high 时：落到上限内 High，实际=${triggerText2}`);
  const triggerUltraCapped = await page.locator('.dsh-codex-reasoning-effort-slider-trigger').evaluate(el => el.classList.contains('ultra'));
  check(triggerUltraCapped, '上限设为 high 且当前处于最右档 High 时，触发按钮应带 ultra 最高档样式');

  // 打开弹窗检查滑块 aria-valuemax == 2（low, medium, high 三档）
  await page.locator('.dsh-codex-reasoning-effort-slider-trigger').click();
  await page.waitForTimeout(250);
  const maxVal = await page.locator('[role="slider"]').getAttribute('aria-valuemax');
  check(maxVal === '2', `滑块档位上限过滤生效（aria-valuemax=2 表示只剩 low/medium/high 三档），实际=${maxVal}`);
  const popupUltraCapped = await page.locator('.dsh-codex-reasoning-effort-slider-popup').evaluate(el => el.classList.contains('ultra'));
  check(popupUltraCapped, '上限设为 high 且滑块位于最右档 High 时，弹窗应带 ultra 最高档特效（紫条/粒子）');
  await page.screenshot({ path: '/tmp/effort-selector-capped.png' });
  results.screenshots.push('/tmp/effort-selector-capped.png');

  // ── 场景 B：旧 host 进程尚未重启（无命名空间）→ 面板仍可渲染且写本地 ──
  await page.evaluate(() => {
    window.__formState = { status: 'unavailable', value: undefined, writable: false };
    for (const fn of window.__formSubs) fn();
    const React = window.React;
    const Comp = window.__slots.section.component;
    const localeT = key => (window.__zh && window.__zh[key]) || key;
    window.__mount(React.createElement(Comp, { t: localeT }));
  });
  await page.waitForTimeout(150);
  await page.locator('.dsh-codex-reasoning-effort-slider-panel-selector').nth(1).click();
  await page.locator('[data-menu-id="high"]').click();
  await page.waitForTimeout(150);
  const localVal = await page.evaluate(() => JSON.parse(window.localStorage.getItem('dsh.codex-slider.effort-prefs') || 'null'));
  check(localVal && localVal.defaultEffort === 'high', `旧 host（未重启）模式下默认档写入本地存储并即时生效：${JSON.stringify(localVal)}`);
  await page.waitForTimeout(300); const hasStyle = await page.evaluate(() => !!document.getElementById("dsh-codex-reasoning-effort-slider-style")); if (!hasStyle) throw new Error("样式未注入 <head>"); await page.screenshot({ path: '/tmp/effort-panel-styled.png', fullPage: true });
  results.screenshots.push('/tmp/effort-panel-local.png');

  // ── 场景 C：按模型单独设置（host 模式，通过模型选择器选模型、设覆盖）──
  await page.evaluate(() => {
    window.localStorage.removeItem('dsh.codex-slider.effort-prefs');
    window.__formState = {
      status: 'ready', writable: true,
      value: { defaultEffort: 'model', maxEffort: 'high', subagentMaxEffort: 'ultra', modelOverrides: {} }
    };
    for (const fn of window.__formSubs) fn();
    const React = window.React;
    const Comp = window.__slots.section.component;
    const localeT = key => (window.__zh && window.__zh[key]) || key;
    window.__mount(React.createElement(Comp, { t: localeT }));
  });
  await page.waitForTimeout(300);

  const modelPickerBtn = page.locator('button[aria-label="选择模型"]').first();
  await modelPickerBtn.click();
  await page.locator('input[aria-label="搜索模型名称或 ID"]').fill('DeepSeek');
  await page.waitForTimeout(80);
  const dsOptions = await page.locator('[role="menu"] button[data-menu-id]').allTextContents();
  check(dsOptions.some(txt => txt.includes('DeepSeek')) && !dsOptions.some(txt => txt.includes('Kimi')),
    `模型选择器搜索过滤生效：${dsOptions.join(', ')}`);
  const dsOptionId = await page.locator('[role="menu"] button[data-menu-id]').first().getAttribute('data-menu-id');
  await page.locator(`[role="menu"] button[data-menu-id="${dsOptionId}"]`).click();
  await page.waitForTimeout(100);

  const maxRowSelector = page.locator('.dsh-codex-reasoning-effort-slider-panel-card').nth(1).locator('button[aria-label="最高推理档位"]');
  const defRowSelector = page.locator('.dsh-codex-reasoning-effort-slider-panel-card').nth(1).locator('button[aria-label="默认推理档位"]');
  await defRowSelector.click();
  const menuIds = await page.locator('[role="menu"] button[data-menu-id]').evaluateAll(els => els.map(e => e.getAttribute('data-menu-id')));
  check(!menuIds.includes('medium') && menuIds.includes('low') && menuIds.includes('inherit'),
    `按模型下拉档位列表只含该模型支持的档位（low/high/max + 继承/默认），实际=${menuIds.join(',')}`);
  await page.locator('[data-menu-id="low"]').click();
  await page.waitForTimeout(150);

  let formVal = await page.evaluate(() => window.__formState.value);
  check(formVal.modelOverrides && formVal.modelOverrides['p1/m-ds']?.defaultEffort === 'low',
    `给 DeepSeek 单独设置默认档 low 写入 modelOverrides：${JSON.stringify(formVal.modelOverrides)}`);

  await modelPickerBtn.click();
  await page.locator('input[aria-label="搜索模型名称或 ID"]').fill('Kimi');
  await page.waitForTimeout(80);
  await page.locator('[role="menu"] button[data-menu-id]').first().click();
  await page.waitForTimeout(80);
  await maxRowSelector.click();
  await page.locator('[data-menu-id="max"]').click();
  await page.waitForTimeout(150);

  formVal = await page.evaluate(() => window.__formState.value);
  check(formVal.modelOverrides['p1/m-full']?.maxEffort === 'max' && formVal.modelOverrides['p1/m-ds']?.defaultEffort === 'low',
    `Kimi 单独上限 max 与 DeepSeek 默认 low 并存：${JSON.stringify(formVal.modelOverrides)}`);

  const chipCount = await page.locator('.dsh-codex-reasoning-effort-slider-panel-chip').count();
  check(chipCount === 2, `已单独配置的模型显示为可点 chips（应为 2 个），实际=${chipCount}`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: '/tmp/effort-per-model-panel.png', fullPage: true });
  results.screenshots.push('/tmp/effort-per-model-panel.png');

  await page.evaluate(() => {
    window.__dirState = { ...window.__dirState, current: { provider: 'p1', model: 'm-full', reasoningEffort: 'high' } };
    for (const fn of window.__dirSubs) fn();
    const React = window.React;
    const Comp = window.__slots.seat.component;
    const localeT = key => (window.__zh && window.__zh[key]) || key;
    const seatInject = window.__slots.seat.opts.inject('session-per-model');
    window.__mount(React.createElement(Comp, {
      ...seatInject, t: localeT, locked: false, available: true,
      sessionId: 'session-per-model', key: 'session-per-model',
      useProjection: () => ({ lastUsed: null, next: null })
    }));
  });
  await page.waitForTimeout(250);
  await page.locator('.dsh-codex-reasoning-effort-slider-trigger').click();
  await page.waitForTimeout(200);
  const kimiMax = await page.locator('[role="slider"]').getAttribute('aria-valuemax');
  check(kimiMax === '4', `Kimi 单独上限为 max 时不受全局 high 限制（aria-valuemax=4 对应 5 档），实际=${kimiMax}`);
  const kimiMaxUltra = await page.locator('.dsh-codex-reasoning-effort-slider-popup').evaluate(el => el.classList.contains('ultra'));
  check(kimiMaxUltra, 'Kimi 单独上限为 max 且当前位于模型默认末档 max 时，弹窗应带 ultra 最高档特效');
  await page.keyboard.press('Escape');
  await page.evaluate(() => {
    window.__dirState = { ...window.__dirState, current: { provider: 'p1', model: 'm-ds', reasoningEffort: 'max' } };
    for (const fn of window.__dirSubs) fn();
  });
  await page.waitForTimeout(300);
  const dsTriggerText = await page.locator('.dsh-codex-reasoning-effort-slider-trigger').innerText();
  check(dsTriggerText.includes('Low'), `切到单独设置了默认 low 的 DeepSeek 时：滑块自动落到 Low，实际=${dsTriggerText}`);

  await page.evaluate(() => {
    const React = window.React;
    const Comp = window.__slots.section.component;
    const localeT = key => (window.__zh && window.__zh[key]) || key;
    window.__mount(React.createElement(Comp, { t: localeT }));
  });
  await page.waitForTimeout(150);
  // 选中 DeepSeek chip 并恢复继承
  await page.locator('.dsh-codex-reasoning-effort-slider-panel-chip').filter({ hasText: 'DeepSeek' }).click();
  await page.getByRole('button', { name: '恢复继承全局' }).click();
  await page.waitForTimeout(150);
  formVal = await page.evaluate(() => window.__formState.value);
  check(!formVal.modelOverrides['p1/m-ds'] && formVal.modelOverrides['p1/m-full']?.maxEffort === 'max',
    `点「恢复继承全局」只清除 DeepSeek 覆盖、保留 Kimi：${JSON.stringify(formVal.modelOverrides)}`);

  if (pageErrors.length > 0) {
    throw new Error('页面运行期间出现未捕获异常: ' + pageErrors.join(' | '));
  }
  console.log(results.assertions.join('\n'));
  console.log('截图:', results.screenshots.join(', '));
} finally {
  await browser.close();
}
