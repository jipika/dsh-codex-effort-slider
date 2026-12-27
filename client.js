window.__ModuleLoader__.load({
  id: '@jipika/dsh-codex-effort-slider',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useLayoutEffect, useRef, useSyncExternalStore } = React;
    // 弹窗必须 portal 到 body：composerSeat 带 position:sticky + z-index:7
    // （官方 ConversationRoot.module.css:485-495），它建立了层叠上下文，
    // 弹窗自己的 z-index 只在该上下文内部生效，对外整体仍是 rank 7，
    // 会被「回到底部」按钮（ChatView.module.css:389, z-index:8）压住。
    // 官方 ModelSelect（ModelSelect.tsx:499/666）与 dsh-codex-subscription 同样
    // 是 createPortal 到 document.body。
    const { createPortal } = require('react-dom');
    const NS = 'dsh-codex-reasoning-effort-slider';
    const zh = {
      choose: '选择模型', effort: '思考等级', reset: '重置为默认', warning: '更快消耗使用额度',
      model: '切换模型', back: '返回', loading: '正在加载模型', empty: '没有可用模型',
      unsupported: '此模型未提供思考等级', retry: '重试', busy: '正在切换', failed: '切换失败',
      unavailable: '此会话不能切换模型', search: '搜索模型', searchEmpty: '没有匹配的模型', clear: '清除搜索',
      provider: '选择供应商',
      groupingTitle: '模型选择器分类方式',
      groupingDesc: '按供应商分类保持现状；按模型分类会把同一模型的不同路由合并成一行，选完模型再选供应商。',
      groupingProvider: '供应商分类', groupingModel: '模型分类',
      fast: '速度', fastOn: '快速模式已开', fastOff: '快速模式已关', fastHint: '走优先服务层，更快但更费额度', speedFast: '快速', speedStandard: '标准',
      levelsTitle: '可用推理强度',
      levelsDesc: '选择在模型控件中显示哪些推理强度级别。可用性因模型而异；当前正在生效的档位总会保留。',
      levelOff: '关闭',
      panelNav: '推理强度',
      panelTitle: '推理强度',
      groupTitle: '推理档位',
      maxEffortTitle: '最高推理档位',
      maxEffortDesc: '限制主会话可使用的最高推理档位。滑块只显示到此档为止，超出上限的继承或请求档位会自动压回上限内。',
      defaultEffortTitle: '默认推理档位',
      defaultEffortDesc: '新建会话或尚未手动选择过档位时的起始档位，不用每次打开滑块调整。选「跟随模型默认」则使用各模型自身的默认档。',
      subagentMaxEffortTitle: '子代理最高推理档位',
      subagentMaxEffortDesc: '限制子代理（subagent）可使用的最高推理档位；子代理请求的档位高于它时会被压到它。',
      followModel: '跟随模型默认',
      noLimit: '不限制',
      panelLoading: '正在加载设置…',
      panelUnavailable: '当前 Host 未提供插件配置命名空间，请确认宿主已加载 dsh-settings 服务。',
      panelSaving: '正在保存…',
      panelSaved: '已自动保存并即时生效',
      panelSaveFailed: '保存失败，请重试',
      panelResetRow: '恢复默认',
      perModelGroupTitle: '按模型单独设置',
      perModelDesc: '选择模型后可单独覆盖它的默认档位和最高档位；设为「继承全局」的项继续跟随上方全局设置。',
      pickModelTitle: '选择模型',
      pickModelDesc: '按供应商分组列出可用模型；已单独配置的模型带有标记，也可点下方标签快速切换。',
      pickModelPlaceholder: '选择要设置的模型…',
      searchModel: '搜索模型名称或 ID',
      searchEmptyModel: '没有匹配的模型',
      inheritGlobal: '继承全局',
      clearModelOverride: '恢复继承全局',
      loadingModels: '正在加载模型列表…',
      modelsLoadFailed: '模型列表加载失败',
      retryModels: '重试',
      overrideBadge: '已单独设置',
      modelRouteLabel: '路由',
      modelGroupConfigured: '已单独设置的模型'
    };
    const en = {
      choose: 'Select model', effort: 'Reasoning effort', reset: 'Reset to default', warning: 'Consumes usage quota faster',
      model: 'Switch model', back: 'Back', loading: 'Loading models', empty: 'No available models',
      unsupported: 'No reasoning levels for this model', retry: 'Retry', busy: 'Switching',
      failed: 'Selection failed', unavailable: 'Model selection unavailable', search: 'Search models', searchEmpty: 'No matching models', clear: 'Clear search',
      provider: 'Select provider',
      groupingTitle: 'Model picker grouping',
      groupingDesc: 'Group by provider keeps the current list. Group by model merges the same model across routes into one row, then asks for a provider.',
      groupingProvider: 'By provider', groupingModel: 'By model',
      fast: 'Speed', fastOn: 'Fast mode on', fastOff: 'Fast mode off', fastHint: 'Priority service tier: quicker, spends quota faster', speedFast: 'Fast', speedStandard: 'Standard',
      levelsTitle: 'Available reasoning levels',
      levelsDesc: 'Choose which reasoning levels the model control shows. Availability varies by model; the level currently in effect is always kept.',
      levelOff: 'Off',
      panelNav: 'Reasoning effort',
      panelTitle: 'Reasoning effort',
      groupTitle: 'Effort levels',
      maxEffortTitle: 'Maximum reasoning effort',
      maxEffortDesc: 'Caps the highest reasoning effort in main sessions. The slider stops here, and inherited or requested efforts above it are clamped down.',
      defaultEffortTitle: 'Default reasoning effort',
      defaultEffortDesc: 'Starting effort for new sessions or sessions where you have not picked a level yet. Choose "Follow model default" to use each model\'s own default.',
      subagentMaxEffortTitle: 'Subagent maximum effort',
      subagentMaxEffortDesc: 'Caps the highest reasoning effort for subagents; child requests above it are clamped down to this level.',
      followModel: 'Follow model default',
      noLimit: 'Unlimited',
      panelLoading: 'Loading settings…',
      panelUnavailable: 'The Host settings service did not expose this plugin\'s config namespace.',
      panelSaving: 'Saving…',
      panelSaved: 'Saved automatically and applied live',
      panelSaveFailed: 'Save failed. Please try again.',
      panelResetRow: 'Reset',
      perModelGroupTitle: 'Per-model overrides',
      perModelDesc: 'Pick a model to override its default and maximum effort. Options left on "Inherit global" keep following the global settings above.',
      pickModelTitle: 'Model',
      pickModelDesc: 'Grouped by provider. Models with custom effort settings are marked, or click a chip below to edit.',
      pickModelPlaceholder: 'Select a model…',
      searchModel: 'Search model name or ID',
      searchEmptyModel: 'No matching models',
      inheritGlobal: 'Inherit global',
      clearModelOverride: 'Reset to global',
      loadingModels: 'Loading models…',
      modelsLoadFailed: 'Could not load models',
      retryModels: 'Retry',
      overrideBadge: 'Customized',
      modelRouteLabel: 'Route',
      modelGroupConfigured: 'Models with custom settings'
    };
    // 档位名称与顺序都以模型目录里的实际数据为准；这张表只在目录没给名称时兜底。
    const labels = { off: 'Off', minimal: 'Minimal', low: 'Low', medium: 'Medium', high: 'High', xhigh: 'XHigh', max: 'Max', ultra: 'Ultra' };
    const EFFORT_ORDER = ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max', 'ultra'];
    function effortName(effort, fallback) {
      return (effort && (effort.name || labels[effort.id] || effort.id)) || fallback || '';
    }
    function effortRank(id) {
      const at = EFFORT_ORDER.indexOf(id);
      return at >= 0 ? at : Number.MAX_SAFE_INTEGER;
    }
    function normalizeEffortSetting(value, fallback) {
      return typeof value === 'string' && EFFORT_ORDER.includes(value) ? value : fallback;
    }
    function normalizeDefaultSetting(value) {
      return value === 'model' ? 'model' : normalizeEffortSetting(value, 'model');
    }
    function normalizeOverrideMax(value) {
      return value === 'inherit' ? 'inherit' : normalizeEffortSetting(value, 'inherit');
    }
    function normalizeOverrideDefault(value) {
      return value === 'inherit' || value === 'model' ? value : normalizeEffortSetting(value, 'inherit');
    }
    /**
     * 归一化按模型覆盖字典：键 `provider/model`，值 { maxEffort, defaultEffort }。
     * 两项都是 'inherit' 视为「未单独设置」，直接从字典里省略，保持配置干净。
     */
    function normalizeModelOverrides(raw) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
      const out = {};
      Object.keys(raw).forEach(key => {
        if (!key || key.indexOf('/') < 0) return;
        const item = raw[key];
        if (!item || typeof item !== 'object') return;
        const maxEffort = normalizeOverrideMax(item.maxEffort);
        const defaultEffort = normalizeOverrideDefault(item.defaultEffort);
        if (maxEffort === 'inherit' && defaultEffort === 'inherit') return;
        out[key] = { maxEffort, defaultEffort };
      });
      return out;
    }
    /**
     * 按「当前模型」解析生效的默认档与最高档上限（优先级：模型单独设置 > 全局设置）。
     * @param prefs - 含全局 defaultEffort / maxEffort / subagentMaxEffort 与 modelOverrides 的快照。
     * @param provider - 会话当前 provider id。
     * @param modelId - 会话当前 model id。
     * @param isChild - 是否子会话（子会话使用 subagentMaxEffort，不套主会话默认档）。
     */
    function resolveEffectiveEffortPrefs(prefs, provider, modelId, isChild) {
      const source = prefs || EFFORT_SETTINGS_DEFAULT_FALLBACK();
      if (isChild) {
        return {
          defaultEffort: 'model',
          maxEffort: normalizeEffortSetting(source.subagentMaxEffort, 'ultra')
        };
      }
      const globalDefault = normalizeDefaultSetting(source.defaultEffort);
      const globalMax = normalizeEffortSetting(source.maxEffort, 'ultra');
      if (!provider || !modelId) return { defaultEffort: globalDefault, maxEffort: globalMax };
      const key = `${provider}/${modelId}`;
      const ov = source.modelOverrides && Object.prototype.hasOwnProperty.call(source.modelOverrides, key)
        ? source.modelOverrides[key] : undefined;
      return {
        defaultEffort: ov && ov.defaultEffort && ov.defaultEffort !== 'inherit' ? ov.defaultEffort : globalDefault,
        maxEffort: ov && ov.maxEffort && ov.maxEffort !== 'inherit' ? ov.maxEffort : globalMax
      };
    }
    function EFFORT_SETTINGS_DEFAULT_FALLBACK() {
      return { defaultEffort: 'model', maxEffort: 'ultra', subagentMaxEffort: 'ultra', modelOverrides: {} };
    }

    /**
     * 按「最高推理档位」上限过滤模型目录里的档位列表。
     * 模型目录的 efforts 本身按强度从低到高排列，但 `medium` 这类中间档可能不在
     * 模型的列表里（例如模型只有 low/high/max），所以按 EFFORT_ORDER 语义比较，
     * 保留所有强度不超过上限的档位；`ultra` 表示不限制。
     */
    function filterEffortsByCeiling(efforts, ceiling) {
      const list = Array.isArray(efforts) ? efforts.slice() : [];
      if (!ceiling || ceiling === 'ultra' || !EFFORT_ORDER.includes(ceiling)) return list;
      const limit = EFFORT_ORDER.indexOf(ceiling);
      const known = list.filter(item => EFFORT_ORDER.indexOf(item.id) >= 0);
      if (known.length > 0) return list.filter(item => effortRank(item.id) <= limit);
      return list;
    }

    /**
     * 取当前滑块可见档位里触发最高档特效（紫色渐变、微光、粒子与标题着色）的末档。
     * 按全局/按模型最高推理档位过滤后，最右端就是当前生效的最高档；只剩单档且不可拖动时不触发，避免空条闪烁。
     */
    function topVisibleEffort(efforts) {
      return Array.isArray(efforts) && efforts.length > 1 ? efforts[efforts.length - 1] : undefined;
    }

    /**
     * 在给定模型上按「默认推理档位」配置选出具体档位 id（用于切模型、重置按钮、无显式档位时兜底）。
     * @param model - 模型目录条目（含 reasoning.efforts / reasoning.defaultEffort，未过滤的原始目录）。
     * @param defaultSetting - 面板配置的默认档（'model' 表示跟随模型默认）。
     * @param ceiling - 面板配置的最高档上限（'ultra' 表示不限制）。
     */
    function preferredEffortForModel(model, defaultSetting, ceiling) {
      const efforts = filterEffortsByCeiling(model?.reasoning?.efforts, ceiling);
      if (efforts.length === 0) return undefined;
      const modelDefault = model?.reasoning?.defaultEffort;
      if (!defaultSetting || defaultSetting === 'model') {
        if (modelDefault !== undefined && efforts.some(item => item.id === modelDefault)) return modelDefault;
        return efforts[efforts.length - 1]?.id;
      }
      if (efforts.some(item => item.id === defaultSetting)) return defaultSetting;
      // 模型没有这一档（如默认 high、模型只有 low/max）：回落到不超过它的最高档，再不行取最低档。
      const target = effortRank(defaultSetting);
      const lower = efforts.filter(item => effortRank(item.id) <= target);
      if (lower.length > 0) return lower[lower.length - 1].id;
      return efforts[0].id;
    }

    const STYLE_ID = 'dsh-codex-reasoning-effort-slider-style';
    let styleReady = false;

    /**
     * 把插件样式幂等注入 <head>。
     *
     * 为什么不能各处渲染 `<style>`：设置行与 composer 选择器是两个独立的渲染点，
     * 早先各自渲染一份；设置页每重渲染一次（切换分类方式就一次）就多出一个
     * 19.6KB 的 style 元素，属于无上限累积。这里按 id 去重写一次，插件重载时
     * flag 复位也能靠 getElementById 兜住已存在的节点。
     */
    function ensureStyles() {
      if (styleReady) return;
      try {
        const head = document.head || document.documentElement;
        if (!head) return;
        let el = document.getElementById(STYLE_ID);
        if (el === null) {
          el = document.createElement('style');
          el.id = STYLE_ID;
          el.setAttribute('data-plugin', 'dsh-codex-reasoning-effort-slider');
          head.appendChild(el);
        }
        if (el.textContent !== styles) el.textContent = styles;
        styleReady = true;
      } catch (e) { /* head 不可用时退回各处渲染的 style 标签 */ }
    }

    // ── 模型分类偏好（供应商分类 / 模型分类）─────────────────────────────
    // 通用设置里那一行与 composer 选择器共用这一个 store：开关一改，选择器
    // 立刻重渲染，不需要重启。持久化走 localStorage，另加 storage 事件让
    // 多标签页之间同步。
    const GROUPING_KEY = 'dsh.codex-slider.grouping';
    const groupingStore = (function () {
      let value = null;
      const listeners = new Set();
      function normalize(raw) { return raw === 'model' ? 'model' : 'provider'; }
      function read() {
        try { return normalize(window.localStorage.getItem(GROUPING_KEY)); } catch (e) { return 'provider'; }
      }
      function get() {
        // 每次都回读 localStorage：别的标签页 / 手改 devtools 写的值也能被看见，
        // 不只是本实例 set() 走过的路径。localStorage 读取本身是同步的内存读。
        value = read();
        return value;
      }
      function emit() { listeners.forEach(fn => { try { fn(); } catch (e) { /* 订阅者自己负责 */ } }); }
      function set(next) {
        const normalized = normalize(next);
        if (get() === normalized) return;
        value = normalized;
        try { window.localStorage.setItem(GROUPING_KEY, normalized); } catch (e) { /* 隐私模式下不持久化 */ }
        emit();
      }
      function subscribe(fn) {
        listeners.add(fn);
        return () => { listeners.delete(fn); };
      }
      try {
        window.addEventListener('storage', event => {
          if (event.key !== GROUPING_KEY) return;
          const next = normalize(event.newValue);
          if (next === value) return;
          value = next;
          emit();
        });
      } catch (e) { /* 没有 window 就只在本实例内生效 */ }
      return { get, set, subscribe };
    })();

    /**
     * 推理强度设置（最高档上限 / 默认档 / 子代理上限）的统一存取桥。
     *
     * 首选真源（官方规范）：Host 插件 Config 的 `.volatile()` 字段 + `ctx.configForms`
     * 读写并持久化到 profile patch（跨设备/标签同步，host 在每次请求冻结前强制压上限）。
     *
     * 兼容窗口：改 host 代码（index.js）后，正在运行的旧 Host 进程尚未重新 import，
     * 它的 Config 只有非 volatile 的 subagentMaxEffort，SettingsForms 不会 serve 本命名空间。
     * 这段窗口内（不重启 DSH）：
     *   - 面板照常显示、照常可改，暂存于 localStorage，滑块过滤与默认档位立即生效；
     *   - 宿主进程重启后命名空间出现，桥自动把本地暂存的非默认项迁移写入 configForms
     *     并清除本地暂存，切回 host 单一真源。
     */
    const EFFORT_SETTINGS_DEFAULT = Object.freeze({
      defaultEffort: 'model', maxEffort: 'ultra', subagentMaxEffort: 'ultra', modelOverrides: Object.freeze({})
    });
    const LOCAL_EFFORT_PREFS_KEY = 'dsh.codex-slider.effort-prefs';
    let effortConfigForm = null;
    function normalizeEffortPrefs(raw) {
      return {
        defaultEffort: normalizeDefaultSetting(raw?.defaultEffort),
        maxEffort: normalizeEffortSetting(raw?.maxEffort, 'ultra'),
        subagentMaxEffort: normalizeEffortSetting(raw?.subagentMaxEffort, 'ultra'),
        modelOverrides: normalizeModelOverrides(raw?.modelOverrides)
      };
    }
    function prefsEqual(a, b) {
      if (a === b) return true;
      if (!a || !b) return false;
      if (a.defaultEffort !== b.defaultEffort || a.maxEffort !== b.maxEffort || a.subagentMaxEffort !== b.subagentMaxEffort) return false;
      return JSON.stringify(a.modelOverrides || {}) === JSON.stringify(b.modelOverrides || {});
    }
    function readLocalEffortPrefs() {
      try {
        const raw = window.localStorage.getItem(LOCAL_EFFORT_PREFS_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? normalizeEffortPrefs(parsed) : null;
      } catch (e) { return null; }
    }
    function writeLocalEffortPrefs(prefs) {
      try { window.localStorage.setItem(LOCAL_EFFORT_PREFS_KEY, JSON.stringify(prefs)); } catch (e) { /* 隐私模式 */ }
    }
    function clearLocalEffortPrefs() {
      try { window.localStorage.removeItem(LOCAL_EFFORT_PREFS_KEY); } catch (e) { /* ignore */ }
    }
    function formHasNamespace(snap) {
      return Boolean(snap && snap.status === 'ready' && snap.value && typeof snap.value === 'object'
        && ('maxEffort' in snap.value || 'defaultEffort' in snap.value || 'subagentMaxEffort' in snap.value));
    }

    const effortPrefsStore = (function () {
      let current = readLocalEffortPrefs() || EFFORT_SETTINGS_DEFAULT;
      let attached = false;
      let unsub = null;
      let migrated = false;
      const listeners = new Set();
      function computeSnapshot() {
        if (!effortConfigForm) {
          const local = readLocalEffortPrefs() || EFFORT_SETTINGS_DEFAULT;
          return prefsEqual(local, current) ? current : local;
        }
        try {
          const snap = effortConfigForm.getSnapshot();
          if (!formHasNamespace(snap)) {
            const local = readLocalEffortPrefs() || EFFORT_SETTINGS_DEFAULT;
            return prefsEqual(local, current) ? current : local;
          }
          // 宿主已提供命名空间：先把未迁移过的本地暂存合并写回 host，再清掉本地。
          const local = readLocalEffortPrefs();
          if (local && !migrated && snap.writable !== false) {
            migrated = true;
            const ops = [];
            if (local.defaultEffort !== 'model' && local.defaultEffort !== snap.value.defaultEffort) {
              ops.push({ op: 'set', path: ['defaultEffort'], value: local.defaultEffort });
            }
            if (local.maxEffort !== 'ultra' && local.maxEffort !== snap.value.maxEffort) {
              ops.push({ op: 'set', path: ['maxEffort'], value: local.maxEffort });
            }
            if (local.subagentMaxEffort !== 'ultra' && local.subagentMaxEffort !== snap.value.subagentMaxEffort) {
              ops.push({ op: 'set', path: ['subagentMaxEffort'], value: local.subagentMaxEffort });
            }
            const localOv = local.modelOverrides || {};
            if (Object.keys(localOv).length > 0) {
              ops.push({ op: 'set', path: ['modelOverrides'], value: localOv });
            }
            if (ops.length > 0) {
              void effortConfigForm.mutate(ops).then(ok => { if (ok) clearLocalEffortPrefs(); });
              const merged = normalizeEffortPrefs({
                ...snap.value,
                ...local,
                modelOverrides: { ...(snap.value.modelOverrides || {}), ...localOv }
              });
              return merged;
            }
            clearLocalEffortPrefs();
          }
          const next = normalizeEffortPrefs(snap.value);
          return prefsEqual(next, current) ? current : next;
        } catch (e) { return current; }
      }
      function emit() { listeners.forEach(fn => { try { fn(); } catch (e) { /* 订阅者自理 */ } }); }
      function syncFromSource() {
        const next = computeSnapshot();
        if (next === current) return false;
        current = next;
        emit();
        return true;
      }
      function subscribeForm() {
        if (unsub || !effortConfigForm) return;
        unsub = effortConfigForm.subscribe(() => { syncFromSource(); });
      }
      return {
        attach() {
          if (attached) return;
          attached = true;
          current = computeSnapshot();
          subscribeForm();
          try {
            window.addEventListener('storage', event => {
              if (event.key === LOCAL_EFFORT_PREFS_KEY) syncFromSource();
            });
          } catch (e) { /* ignore */ }
        },
        rebind() {
          if (!attached) return;
          subscribeForm();
          syncFromSource();
        },
        forceSync() { syncFromSource(); },
        detach() {
          if (typeof unsub === 'function') { try { unsub(); } catch (e) { /* ignore */ } }
          unsub = null;
          attached = false;
        },
        getSnapshot() { return current; },
        subscribe(fn) {
          listeners.add(fn);
          return () => { listeners.delete(fn); };
        }
      };
    })();

    /**
     * 面板统一视图：{ mode: 'host'|'local', value, writable, loading, set, resetAll, failed }。
     * 使用 uSES 订阅 store，保证面板和 composer 选择器看到的永远是同一份状态。
     */
    function useEffortSettingsView() {
      const value = useSyncExternalStore(effortPrefsStore.subscribe, effortPrefsStore.getSnapshot);
      const [tick, setTick] = useState(0);
      const [busy, setBusy] = useState(false);
      const [failed, setFailed] = useState(false);
      const [savedTick, setSavedTick] = useState(false);
      const timerRef = useRef(null);
      useEffect(() => {
        if (!effortConfigForm) return undefined;
        const unsub = effortConfigForm.subscribe(() => setTick(v => v + 1));
        return () => { unsub(); if (timerRef.current) clearTimeout(timerRef.current); };
      }, [effortConfigForm]);

      let hostSnap = null;
      try { hostSnap = effortConfigForm ? effortConfigForm.getSnapshot() : null; } catch (e) { hostSnap = null; }
      const hostReady = formHasNamespace(hostSnap);
      const writable = hostReady ? hostSnap.writable !== false : true;

      function flashSaved() {
        setSavedTick(true);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setSavedTick(false), 2000);
      }
      return {
        mode: hostReady ? 'host' : 'local',
        value,
        writable,
        loading: !hostReady && !effortConfigForm,
        busy,
        failed,
        savedTick,
        set(field, nextValue) {
          if (!writable || busy) return;
          setBusy(true);
          setFailed(false);
          if (hostReady) {
            let p;
            try { p = Promise.resolve(effortConfigForm.set(field, nextValue)); } catch (e) { p = Promise.reject(e); }
            p.then(ok => {
              if (ok === false) {
                setFailed(true);
                // host 拒绝（例如配置被命令行覆盖）：回落本地保证选择器可用
                writeLocalEffortPrefs(normalizeEffortPrefs({ ...value, [field]: nextValue }));
                effortPrefsStore.forceSync();
              } else flashSaved();
            }).catch(() => setFailed(true)).finally(() => setBusy(false));
          } else {
            writeLocalEffortPrefs(normalizeEffortPrefs({ ...value, [field]: nextValue }));
            effortPrefsStore.forceSync();
            setBusy(false);
            flashSaved();
          }
        },
        /** 写入某个路由键（`provider/model`）的覆盖项；partial 字段与当前合并，全为 inherit 时移除该键。 */
        setModelOverride(key, partial) {
          if (!key || typeof key !== 'string' || !writable || busy) return;
          const prev = value.modelOverrides || {};
          const base = prev[key] || { maxEffort: 'inherit', defaultEffort: 'inherit' };
          const merged = {
            maxEffort: normalizeOverrideMax(partial.maxEffort !== undefined ? partial.maxEffort : base.maxEffort),
            defaultEffort: normalizeOverrideDefault(partial.defaultEffort !== undefined ? partial.defaultEffort : base.defaultEffort)
          };
          const next = { ...prev };
          if (merged.maxEffort === 'inherit' && merged.defaultEffort === 'inherit') delete next[key];
          else next[key] = merged;
          return this.set('modelOverrides', normalizeModelOverrides(next));
        },
        clearModelOverride(key) {
          return this.setModelOverride(key, { maxEffort: 'inherit', defaultEffort: 'inherit' });
        },
        resetAll() {
          if (!writable || busy) return;
          setBusy(true);
          setFailed(false);
          if (hostReady) {
            void effortConfigForm.mutate([
              { op: 'set', path: ['maxEffort'], value: 'ultra' },
              { op: 'set', path: ['defaultEffort'], value: 'model' },
              { op: 'set', path: ['subagentMaxEffort'], value: 'ultra' },
              { op: 'set', path: ['modelOverrides'], value: {} }
            ]).then(ok => {
              clearLocalEffortPrefs();
              if (ok === false) setFailed(true);
              else flashSaved();
            }).catch(() => setFailed(true)).finally(() => setBusy(false));
          } else {
            clearLocalEffortPrefs();
            effortPrefsStore.forceSync();
            setBusy(false);
            flashSaved();
          }
        }
      };
    }

    /** 由 apply() 注入：跨插件调用 dsh-codex-subscription 的 preferences 端点。 */
    let codexRpc = null;

    /**
     * 「快速模式」状态：直接读 dsh-codex-subscription 的 preferences 端点。
     *
     * 快速模式（fast / ultrafast）是**订阅插件自己的设置**，不是模型目录字段，
     * 所以这里不自己猜能力：fastModels 由插件按模型目录的 supportsFast 算好，
     * 我们再拿它判断"当前这个模型能不能开"。宿主没装订阅插件时两个调用都会失败，
     * 静默保持"不支持"，控件自然不出现。
     */
    const CODEX_CHANNEL = '/api';
    const codexSpeedStore = (function () {
      let state = { loaded: false, speedMode: 'standard', fastModels: [], ultrafastModels: [] };
      const listeners = new Set();
      function emit() { listeners.forEach(fn => { try { fn(); } catch (e) { /* 订阅者自理 */ } }); }
      function get() { return state; }
      async function call(endpoint, payload) {
        if (!codexRpc) return undefined;
        const response = await codexRpc.call(CODEX_CHANNEL, 'codex-subscription/' + endpoint, payload ?? {});
        return response && response.ok ? response.value : undefined;
      }
      async function load() {
        if (!codexRpc) return;
        try {
          const [status, models] = await Promise.all([
            call('preferences/status'),
            call('preferences/models'),
          ]);
          if (status === undefined && models === undefined) return;
          state = {
            loaded: true,
            speedMode: status?.speedMode === 'fast' || status?.speedMode === 'ultrafast' ? status.speedMode : 'standard',
            fastModels: Array.isArray(models?.fastModels) ? models.fastModels : [],
            ultrafastModels: Array.isArray(models?.ultrafastModels) ? models.ultrafastModels : [],
          };
          emit();
        } catch (e) { /* 没装订阅插件 / 通道不可用：保持不支持 */ }
      }
      async function setFast(enabled) {
        const next = enabled ? 'fast' : 'standard';
        const previous = state;
        state = { ...state, speedMode: next };
        emit();
        try {
          const value = await call('preferences/update', { speedMode: next });
          // 宿主可能归一化或拒绝，以它的回包为准。
          if (value?.speedMode !== undefined) {
            state = { ...state, speedMode: value.speedMode === 'ultrafast' ? 'ultrafast' : value.speedMode === 'fast' ? 'fast' : 'standard' };
            emit();
          }
        } catch (e) {
          state = previous;
          emit();
        }
      }
      function subscribe(fn) {
        listeners.add(fn);
        return () => { listeners.delete(fn); };
      }
      return { get, load, setFast, subscribe };
    })();

    /**
     * 一个模型条目的合并键：**按显示名归一**，id 只作兜底。
     *
     * 为什么不用 id：同一模型在不同 provider 下的 id 写法差异是常态，光靠 id
     * 归一会漏合并。实测样本（本机目录）：
     *   · xdpool 同时有 `kimi-k3-1` 和 `kimi-k3`，两者 name 都是 Kimi-K3
     *     → 旧规则得到 kimik31 / kimik3，不相等，界面上出现两行同名；
     *   · xdpool 同时有 `hy3` 和 `hy3-x`，name 都是 Hy3，同样两行；
     *   · `gpt-6.1-sol` 在 gpt 下 name 是 "gpt-6.1-sol"、在 heihei 下是
     *     "GPT-6.1 Sol"，只有按名归一并抹掉空格/连字符才对得上。
     *
     * 归一化只抹**空白与 - _ .** 三种分隔符，方括号、中文、冒号一律保留——这是
     * 防误并的关键：`[福利]gemini-3.8-flash` 必须与裸名 `gemini-3.8-flash` 分属
     * 两组（福利版限流与定价都不同），`[满血F]gemini-4-argon` 同理。
     *
     * name 为空时才回落到 id 的最后一段；此时**不**把 id 当显示名再走名称归一，
     * 否则 `Qwen/Qwen3.8-Max` 的斜杠会留在键里。
     */
    function nameKeyOf(model) {
      const raw = String(model?.name == null ? '' : model.name);
      const at = raw.indexOf(' · ');
      const base = (at > 0 ? raw.slice(0, at) : raw).trim();
      return base ? base.toLowerCase().replace(/[\s\-_.]+/g, '') : '';
    }

    /**
     * id 归一：去掉 `vendor/` 前缀（取最后一段）、小写、只留字母数字。
     *
     * 为什么需要它：有的 provider 在 id 里带 vendor 前缀（`xiaomi/mimo-v2.6-pro`），
     * 有的不带（`mimo-v2.6-pro`），而它们的 name 也各写各的（`Xiaomi MiMo-V2.6-Pro`
     * 与 `MiMo-V2.6-Pro`）。光看 name 会把同一个模型拆成两行。
     *
     * 不剥 ` · 倍率`：实际数据里这种尾巴只出现在 name 侧，id 从未带过，盲剥会
     * 扩大归一并制造误合并。
     */
    function idKeyOf(model) {
      const id = String(model?.id == null ? '' : model.id);
      const slash = id.lastIndexOf('/');
      const tail = slash >= 0 ? id.slice(slash + 1) : id;
      return tail.toLowerCase().replace(/[^a-z0-9]+/g, '') || id.toLowerCase();
    }

    function modelKey(model) {
      return nameKeyOf(model) || idKeyOf(model);
    }

    /** name 里带方括号/中文修饰前缀（`[福利]`、`[满血F]`）时，说明它是刻意的变体，不参与 id 合并。 */
    function hasDecoratedName(key) {
      return /[^\x00-\x7F]/.test(key);
    }

    /**
     * 两条模型条目是否属于同一个模型（分组时用）。
     *
     * 判据（按优先级）：
     *   ① name 归一后相等 → 同一模型（覆盖 `Kimi-K3` / `Kimi K3` 这类 id 不同名同）；
     *   ② 否则，id 归一后相等 **且两边 name 都没有方括号/中文修饰前缀** → 同一模型
     *     （覆盖 `xiaomi/mimo-v2.6-pro` 与 `mimo-v2.6-pro` 这类 id 带 vendor 前缀）。
     *
     * ② 的排除条件来自真实反例：`[福利]gemini-3.8-flash` 与 `gemini-3.8-flash` 是
     * 同一上游的两个计费通道，id 相同但必须分行显示，否则用户分不清扣的是哪个额度。
     */
    function sameModel(a, b) {
      const na = nameKeyOf(a), nb = nameKeyOf(b);
      if (na !== '' && nb !== '' && na === nb) return true;
      const ia = idKeyOf(a), ib = idKeyOf(b);
      if (ia === '' || ia !== ib) return false;
      return !hasDecoratedName(na) && !hasDecoratedName(nb);
    }

    /**
     * 模型显示名去掉 provider 拼进去的 ` · 倍率/徽标` 尾巴。倍率本身不丢——
     * 它仍然出现在供应商那一层（providers 面板里显示原始 name）。
     */
    function baseModelName(name, fallback) {
      const text = String(name == null ? '' : name);
      const at = text.indexOf(' · ');
      const head = at > 0 ? text.slice(0, at) : text;
      return head || fallback || text;
    }

    /**
     * 显示名需要简写的 provider，按 id **白名单**列。
     *
     * 这两个插件的 DISPLAY_NAME 分别叫 "DSH CommandCode Go" / "DSH OpenCode Go"
     * （各自 provider-identity 模块里写死）。`DSH ` 前缀和结尾的 `Go` 都不承载
     * 信息，在选择器几十像素宽的行里只会被截断成 "CommandCode G…"。
     *
     * 为什么用白名单而不是「凡是以 DSH 开头/以 Go 结尾就裁」：那条全局规则会让
     * 将来任何一个名字碰巧带这两个词的 provider 被静默改名，而且没人会记得有这
     * 条隐式约定。白名单增补时是显式的。本机 provider 清单里没有不带 -go 的同系
     * provider，所以裁完不会与别的名字撞车。
     */
    const SHORTENED_PROVIDERS = new Set(['dsh-commandcode-go', 'dsh-opencode-go']);

    /**
     * 供应商显示名。
     *
     * 白名单里的 provider 去掉 `DSH ` 前缀与结尾的 ` Go`；其余原样返回。
     * 只匹配「开头 DSH + 至少一个空白」与「空白 + 结尾 Go」，所以 `DSHX Foo`、
     * `Foo DSH Bar`、`Google`（结尾不是 ` go`）、`Go Lang`（Go 在开头）都不受影响。
     *
     * 注意：这是**展示层**处理。官方 /model 弹窗读的是同一份 group.name，那边
     * 仍显示原名；要全局改得改 provider 插件自己（第三方包，改元数据升级会丢）。
     * @param provider - 目录里的 provider 分组（含 id 与 name）。
     * @returns 简写后的显示名；简写为空时回落到原始 name，再空则回落 id。
     */
    function providerLabel(provider) {
      const raw = String(provider?.name == null ? '' : provider.name).trim();
      const id = String(provider?.id == null ? '' : provider.id);
      if (SHORTENED_PROVIDERS.has(id)) {
        const short = raw.replace(/^dsh\s+/i, '').replace(/\s+go$/i, '').trim();
        if (short) return short;
      }
      return raw || id;
    }

    /**
     * 判断是否为 Magpie 网关写入的路由（`magpie` / `magpie-responses` / `magpie-anthropic` / `magpie-gemini`）。
     * Magpie 会在每个模型的 `name` 末尾拼 ` · <上游供应商>`（如 `Gemini Neon · Antigravity (agy TUI)`），
     * 展示层把上游提到渠道名、把模型名还干净，避免底部按钮和二级列表出现冗长尾巴与双重 `·`。
     */
    function isMagpieProvider(provider) {
      const id = String(provider?.id == null ? '' : provider.id);
      return id === 'magpie' || /^magpie-(?:responses|anthropic|gemini)$/.test(id);
    }

    /** 从 Magpie 模型名（`<模型> · <上游>`）里抽取并简化上游标签。 */
    function magpieUpstreamLabel(model) {
      const raw = String(model?.name == null ? '' : model.name);
      const at = raw.indexOf(' · ');
      if (at <= 0) return '';
      const tail = raw.slice(at + 3).trim();
      if (!tail) return '';
      if (/^routing group$/i.test(tail)) return '路由组';
      const cleaned = tail
        .replace(/\s*\(agy\s+(?:tui|cli)\)\s*$/i, '')
        .replace(/^Volcengine Ark$/i, 'Volcengine')
        .trim();
      return cleaned || tail;
    }

    /**
     * 具体路由条目的渠道显示名：
     *   · 非 Magpie 路由沿用 `providerLabel(provider)`；
     *   · Magpie 路由把 ` · <上游>` 提到渠道行（`Magpie · Antigravity` / `Magpie · ChatGPT` /
     *     `Magpie · ZCode` 等），并抹掉 `· Responses` / `· Anthropic` 协议后缀。
     */
    function sourceProviderLabel(provider, model) {
      if (isMagpieProvider(provider)) {
        const upstream = magpieUpstreamLabel(model);
        return upstream ? `Magpie · ${upstream}` : 'Magpie';
      }
      return providerLabel(provider);
    }

    /**
     * 具体路由条目的模型显示名：
     *   · Magpie 路由已把 ` · <上游>` 提到渠道名，这里只留干净模型名（如 `Gemini Neon`）；
     *   · 其它路由保持原样（保留 `xdpool` 等在 providers 面板里的 ` · x0.5` 倍率尾巴）。
     */
    function sourceModelName(provider, model, fallback) {
      if (isMagpieProvider(provider)) {
        return baseModelName(model?.name, fallback ?? model?.id);
      }
      return model?.name || fallback || model?.id || '';
    }

    /**
     * 排序用的大系列键：GPT、Claude、Gemini、Qwen 等，跨版本与规格聚拢。
     * 只影响相邻排列，不参与 sameModel 去重：Sol/Terra、不同版本、福利通道
     * 仍是独立模型行。供应商路径、展示前缀只在这个排序键里剥掉。
     * 未知系列按首个版本数字前的名称归类；无版本号时保留原键。
     * @param key - modelKey() 的输出。
     * @returns 大系列键。
     */
    function familyKey(key) {
      const bare = key.slice(key.lastIndexOf('/') + 1)
        .replace(/^(?:\[[^\]]*\]|【[^】]*】|\([^)]*\)|（[^）]*）)+/, '');
      const family = bare.match(/^(?:openai:?|anthropic:?|google:?|xiaomi:?|inception:?)?(chatgpt|gpt|claude|gemini|qwen|kimi|glm|grok|deepseek|minimax|mimo|seed|doubao|hunyuan|mercury|llama|mistral|swe|hy(?=\d))/);
      if (family) return family[1] === 'chatgpt' ? 'gpt' : family[1] === 'hy' ? 'hunyuan' : family[1];
      const versioned = bare.match(/^([a-z]+?)(?:v?\d)/);
      return versioned ? versioned[1] : key;
    }

    /** 窄屏（H5）口径与 dsh-h5-adapter 一致：<=1023px。 */
    function narrowQuery() {
      try { return window.matchMedia('(max-width:1023px)'); } catch (e) { return null; }
    }

    /** 当前是否窄屏（一次性读取，非响应式）。 */
    function isNarrow() {
      const query = narrowQuery();
      return query !== null && query.matches === true;
    }

    /** 订阅断点变化，供面板布局与行高使用。 */
    function useNarrow() {
      const [narrow, setNarrow] = useState(isNarrow);
      useEffect(() => {
        const query = narrowQuery();
        if (query === null) return undefined;
        const update = () => setNarrow(query.matches === true);
        update();
        if (typeof query.addEventListener === 'function') query.addEventListener('change', update);
        else if (typeof query.addListener === 'function') query.addListener(update);
        return () => {
          if (typeof query.removeEventListener === 'function') query.removeEventListener('change', update);
          else if (typeof query.removeListener === 'function') query.removeListener(update);
        };
      }, []);
      return narrow;
    }
    const styles = `
      .dsh-codex-reasoning-effort-slider-root{position:relative;display:inline-flex;font-family:var(--dsw-font-family);font-size:14px;letter-spacing:0}
      .dsh-codex-reasoning-effort-slider-root *,.dsh-codex-reasoning-effort-slider-portal *{box-sizing:border-box;corner-shape:round}
      .dsh-codex-reasoning-effort-slider-root button,.dsh-codex-reasoning-effort-slider-portal button{font:inherit;cursor:pointer;border:0}
      .dsh-codex-reasoning-effort-slider-trigger{display:inline-flex;align-items:center;gap:4px;min-width:0;max-width:min(360px,45cqw);height:28px;padding:0 4px 0 8px;background:transparent;color:var(--dsw-alias-label-secondary);border-radius:var(--dsw-radius-sm);font-size:13px!important;line-height:20px;flex:none}
      .dsh-codex-reasoning-effort-slider-trigger:hover{background:var(--dsw-alias-interactive-bg-hover)}
      .dsh-codex-reasoning-effort-slider-trigger>.dsh-codex-reasoning-effort-slider-icon,.dsh-codex-reasoning-effort-slider-trigger>.dsh-codex-reasoning-effort-slider-chevron{transition:transform .18s ease}
      .dsh-codex-reasoning-effort-slider-trigger[aria-expanded=true]>.dsh-codex-reasoning-effort-slider-icon,.dsh-codex-reasoning-effort-slider-trigger[aria-expanded=true]>.dsh-codex-reasoning-effort-slider-chevron{transform:rotate(180deg)}
      .dsh-codex-reasoning-effort-slider-trigger[aria-busy=true]{opacity:.7}
      .dsh-codex-reasoning-effort-slider-caption{display:var(--dsh-composer-model-text-display,inline);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .dsh-codex-reasoning-effort-slider-trigger-effort{color:var(--dsw-alias-label-caption)}
      .dsh-codex-reasoning-effort-slider-trigger.ultra .dsh-codex-reasoning-effort-slider-trigger-effort{color:#9c4ce3}
      .dsh-codex-reasoning-effort-slider-compact{display:var(--dsh-composer-model-icon-display,none)}
      .dsh-codex-reasoning-effort-slider-official-icon{width:16px;height:16px;flex:none;color:var(--dsw-alias-label-primary)}
      .dsh-codex-reasoning-effort-slider-chevron{flex:none;color:var(--dsw-alias-label-caption)}
      .dsh-codex-reasoning-effort-slider-root button:disabled,.dsh-codex-reasoning-effort-slider-portal button:disabled{cursor:default;opacity:.5}
      .dsh-codex-reasoning-effort-slider-root button:focus-visible,.dsh-codex-reasoning-effort-slider-portal button:focus-visible,.dsh-codex-reasoning-effort-slider-rail:focus-visible{outline:2px solid var(--dsw-focus-ring-color);outline-offset:2px}
      /* portal 到 body 后的容器：脱离 .root 后 font-family 不再自动继承，这里补上。 */
      .dsh-codex-reasoning-effort-slider-portal{font-family:var(--dsw-font-family);font-size:14px;letter-spacing:0}
      .dsh-codex-reasoning-effort-slider-popup{position:fixed;bottom:40px;left:12px;width:272px;max-width:calc(100vw - 24px);height:104px;padding:0;background:var(--dsw-menu-surface-fill,var(--dsw-alias-bg-layer-2));border-radius:var(--dsw-radius-lg);box-shadow:var(--dsw-elevation-prominent);backdrop-filter:var(--dsw-menu-backdrop-filter);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);z-index:120;transform-origin:bottom left;transition:opacity .18s ease,transform .18s ease,height .2s cubic-bezier(.2,.8,.2,1),visibility 0s}
      .dsh-codex-reasoning-effort-slider-popup.closed{opacity:0;pointer-events:none;visibility:hidden;transform:translateY(5px) scale(.98);transition-delay:0s,0s,0s,.18s}
      .dsh-codex-reasoning-effort-slider-pane{position:absolute;left:0;right:0;bottom:0;opacity:1;transform:translateY(0);transition:opacity .14s ease,transform .2s ease,visibility 0s}
      .dsh-codex-reasoning-effort-slider-pane.hidden{opacity:0;pointer-events:none;visibility:hidden;transform:translateY(5px);transition-delay:0s,0s,.14s}
      .dsh-codex-reasoning-effort-slider-main{height:104px}
      .dsh-codex-reasoning-effort-slider-icon{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex:none}
      .dsh-codex-reasoning-effort-slider-small{width:14px;height:14px}
      .dsh-codex-reasoning-effort-slider-tool{position:absolute;top:7px;width:28px;height:28px;display:flex;align-items:center;justify-content:center;padding:0;background:transparent;border-radius:8px;color:var(--dsw-alias-label-caption)}
      .dsh-codex-reasoning-effort-slider-tool:hover{background:var(--dsw-alias-interactive-bg-hover)}
      .dsh-codex-reasoning-effort-slider-reset{right:7px}
      .dsh-codex-reasoning-effort-slider-tool>.dsh-codex-reasoning-effort-slider-icon{width:16px;height:16px}
      .dsh-codex-reasoning-effort-slider-model-link{position:absolute;left:43px;right:43px;top:8px;height:42px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2px 4px;background:transparent;border-radius:5px;transition:opacity .2s ease}
      .dsh-codex-reasoning-effort-slider-model-link:hover{background:var(--dsw-alias-interactive-bg-hover)}
      .dsh-codex-reasoning-effort-slider-heading{display:flex;gap:3px;justify-content:center;align-items:center;max-width:100%;height:20px;color:#3989e9;font-size:14px;line-height:20px}
      .dsh-codex-reasoning-effort-slider-popup.ultra .dsh-codex-reasoning-effort-slider-heading{color:#9c4ce3}
      .dsh-codex-reasoning-effort-slider-heading .dsh-codex-reasoning-effort-slider-icon{width:10px;height:10px;color:var(--dsw-alias-label-caption)}
      /* 第二行「模型名 · 供应商」：撑满整行再居中，供应商的宽度上限按整行宽度算，
         不按两段文字收缩后的宽度算。空间不够时先截模型名，供应商最多占 60%
         才开始截（约 107px，与模型列表右侧供应商名 42% 的绝对宽度相当）。 */
      .dsh-codex-reasoning-effort-slider-model{display:flex;align-self:stretch;justify-content:center;align-items:baseline;gap:4px;min-width:0;height:18px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;white-space:nowrap;overflow:hidden}
      .dsh-codex-reasoning-effort-slider-model-name{min-width:0;overflow:hidden;text-overflow:ellipsis}
      .dsh-codex-reasoning-effort-slider-model-provider{flex:none;max-width:60%;overflow:hidden;text-overflow:ellipsis;color:var(--dsw-alias-label-tertiary)}
      .dsh-codex-reasoning-effort-slider-tool,.dsh-codex-reasoning-effort-slider-warning{transition:opacity .2s ease}
      .dsh-codex-reasoning-effort-slider-warning{position:absolute;left:29px;right:29px;top:20px;text-align:center;line-height:18px;font-size:13px;opacity:0;pointer-events:none}
      .dsh-codex-reasoning-effort-slider-warning span{display:inline-block;background:linear-gradient(90deg,#a965dd 0%,#a965dd 42%,#653780 50%,#a965dd 58%,#a965dd 100%);background-size:300% 100%;background-position:0% 0;background-clip:text;-webkit-background-clip:text;color:transparent;-webkit-text-fill-color:transparent}
      .dsh-codex-reasoning-effort-slider-popup.message .dsh-codex-reasoning-effort-slider-model-link,.dsh-codex-reasoning-effort-slider-popup.message .dsh-codex-reasoning-effort-slider-tool{opacity:0;pointer-events:none}
      .dsh-codex-reasoning-effort-slider-popup.message .dsh-codex-reasoning-effort-slider-warning{opacity:1}
      .dsh-codex-reasoning-effort-slider-popup.message .dsh-codex-reasoning-effort-slider-warning span{animation:dsh-codex-reasoning-effort-slider-sweep 1.1s linear .2s 1 both}
      @keyframes dsh-codex-reasoning-effort-slider-sweep{from{background-position:100% 0}to{background-position:0% 0}}
      .dsh-codex-reasoning-effort-slider-rail{position:absolute;left:12px;right:12px;top:65px;height:26px;border-radius:16px;background:var(--dsw-alias-border-l2);touch-action:none;cursor:grab}
      .dsh-codex-reasoning-effort-slider-rail.dragging{cursor:grabbing}
      .dsh-codex-reasoning-effort-slider-fill,.dsh-codex-reasoning-effort-slider-sparks{position:absolute;inset:0 auto 0 0;width:calc((100% - 30px)*var(--dsh-codex-reasoning-effort-slider-pos,0) + 15px);border-radius:16px;overflow:hidden;pointer-events:none;transition:width .18s cubic-bezier(.2,.8,.2,1)}
      .dsh-codex-reasoning-effort-slider-fill{background:#3988f6;overflow:hidden;transition:width .18s cubic-bezier(.2,.8,.2,1),opacity .12s ease}
      .dsh-codex-reasoning-effort-slider-fill.empty{opacity:0}
      .dsh-codex-reasoning-effort-slider-fill:after{content:"";position:absolute;inset:-12px -24px;border-radius:28px;background:linear-gradient(95deg,#3065de 0%,#7757ee 32%,#b052f1 53%,#7d42e7 76%,#5631d0 100%);filter:blur(5px);opacity:0;mask-image:linear-gradient(90deg,transparent 0%,#000 22%,#000 78%,transparent 100%);-webkit-mask-image:linear-gradient(90deg,transparent 0%,#000 22%,#000 78%,transparent 100%);transform:translateX(42%);transform-origin:right center;transition:transform 1.8s cubic-bezier(.16,1,.3,1),opacity 1.25s ease,filter 1.8s ease}
      .dsh-codex-reasoning-effort-slider-popup.ultra .dsh-codex-reasoning-effort-slider-fill:after{opacity:.9;transform:translateX(0)}
      .dsh-codex-reasoning-effort-slider-popup.ultra .dsh-codex-reasoning-effort-slider-fill:before{content:"";position:absolute;inset:-10px -40px;background:linear-gradient(100deg,transparent 18%,#ffffff08 35%,#ffffff30 48%,#ffffff06 66%,transparent 84%);animation:dsh-codex-reasoning-effort-slider-shimmer 4.5s ease-in-out infinite alternate;z-index:1}
      @keyframes dsh-codex-reasoning-effort-slider-colorflow{from{background-position:0 0}to{background-position:100% 0}}
      @keyframes dsh-codex-reasoning-effort-slider-shimmer{from{transform:translateX(-45%)}to{transform:translateX(45%)}}
      .dsh-codex-reasoning-effort-slider-dot{position:absolute;top:11px;left:calc((100% - 30px)*var(--dsh-codex-reasoning-effort-slider-tick) + 15px);width:4px;height:4px;margin-left:-2px;border-radius:50%;background:var(--dsw-alias-label-caption);pointer-events:none;transition:opacity .18s ease .22s,transform .14s ease}
      .dsh-codex-reasoning-effort-slider-dot.passed{background:#ffffff65}.dsh-codex-reasoning-effort-slider-dot.hovered{transform:scale(1.75)}
      .dsh-codex-reasoning-effort-slider-popup.ultra .dsh-codex-reasoning-effort-slider-dot{opacity:0;transition-delay:0s}
      .dsh-codex-reasoning-effort-slider-sparks{opacity:0;transition:width .18s cubic-bezier(.2,.8,.2,1),opacity .25s ease}
      .dsh-codex-reasoning-effort-slider-popup.ultra .dsh-codex-reasoning-effort-slider-sparks{opacity:1}
      .dsh-codex-reasoning-effort-slider-particles{display:block;width:var(--dsh-codex-reasoning-effort-slider-rail-width,248px);height:26px}
      .dsh-codex-reasoning-effort-slider-knob{position:absolute;left:calc((100% - 30px)*var(--dsh-codex-reasoning-effort-slider-pos,0));top:-2px;width:30px;height:30px;border-radius:50%;background:var(--dsw-alias-bg-layer-2);background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 85%,transparent);-webkit-backdrop-filter:blur(20px) saturate(1.15);backdrop-filter:blur(20px) saturate(1.15);box-shadow:var(--dsw-elevation-panel);border:.5px solid var(--dsw-alias-border-l1);pointer-events:auto;cursor:grab;transform:scale(1);transition:left .18s cubic-bezier(.2,.8,.2,1),transform .14s ease}
      .dsh-codex-reasoning-effort-slider-knob:hover,.dsh-codex-reasoning-effort-slider-rail.dragging .dsh-codex-reasoning-effort-slider-knob{transform:scale(1.08)}
      .dsh-codex-reasoning-effort-slider-rail.dragging .dsh-codex-reasoning-effort-slider-knob{cursor:grabbing}
      .dsh-codex-reasoning-effort-slider-burst{position:absolute;left:calc(100% - 41px);top:-13px;width:52px;height:52px;pointer-events:none;z-index:4}
      .dsh-codex-reasoning-effort-slider-tooltip{position:absolute;bottom:calc(100% + 4px);padding:6px 9px;white-space:nowrap;background:var(--dsw-alias-bg-layer-2);box-shadow:var(--dsw-elevation-panel);border-radius:8px;font-size:12px;line-height:18px;text-align:center;color:var(--dsw-alias-label-primary);opacity:0;pointer-events:none;transition:opacity .12s;z-index:130}
      .dsh-codex-reasoning-effort-slider-tooltip span{color:var(--dsw-alias-label-secondary)}
      .dsh-codex-reasoning-effort-slider-reset .dsh-codex-reasoning-effort-slider-tooltip{right:-15px}
      .dsh-codex-reasoning-effort-slider-tool:hover .dsh-codex-reasoning-effort-slider-tooltip,.dsh-codex-reasoning-effort-slider-tool:focus-visible .dsh-codex-reasoning-effort-slider-tooltip{opacity:1}
      .dsh-codex-reasoning-effort-slider-models{height:100%;padding:4px;display:flex;flex-direction:column;overflow:hidden}
      .dsh-codex-reasoning-effort-slider-models-scroll{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain}
      .dsh-codex-reasoning-effort-slider-menu-back{display:flex;align-items:center;justify-content:center;flex:none;margin-left:auto;width:24px;height:24px;padding:0;border-radius:var(--dsw-radius-md);background:transparent;color:var(--dsw-alias-label-tertiary)}
      .dsh-codex-reasoning-effort-slider-menu-back:hover{background:var(--dsw-alias-interactive-bg-hover)}
      .dsh-codex-reasoning-effort-slider-search-row{display:flex;align-items:center;gap:2px;flex:none;margin:2px 0 3px}
      .dsh-codex-reasoning-effort-slider-search-field{position:relative;flex:1;min-width:0}
      .dsh-codex-reasoning-effort-slider-search{width:100%;height:28px;padding:5px 30px 5px 7px;border:0;border-radius:var(--dsw-radius-md);background:transparent;color:inherit;font:inherit;font-size:12px;line-height:normal;outline:none}
      .dsh-codex-reasoning-effort-slider-search:focus{background:var(--dsw-alias-interactive-bg-hover)}
      .dsh-codex-reasoning-effort-slider-search::-webkit-search-cancel-button,.dsh-codex-reasoning-effort-slider-search::-webkit-search-decoration{display:none}
      .dsh-codex-reasoning-effort-slider-search-clear{position:absolute;top:50%;right:4px;transform:translateY(-50%);display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border-radius:50%;background:transparent;color:var(--dsw-alias-label-secondary)}
      .dsh-codex-reasoning-effort-slider-search-clear:hover{background:var(--dsw-alias-interactive-bg-hover)}
      .dsh-codex-reasoning-effort-slider-group{position:relative}
      .dsh-codex-reasoning-effort-slider-group+.dsh-codex-reasoning-effort-slider-group{margin-top:3px}
      .dsh-codex-reasoning-effort-slider-group-heading{padding:4px 7px 2px;background:transparent;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px;font-weight:500}
      .dsh-codex-reasoning-effort-slider-option{width:100%;min-height:34px;display:flex;align-items:center;gap:6px;text-align:left;padding:5px 7px;border-radius:var(--dsw-radius-md);background:transparent;color:var(--dsw-alias-label-primary);font-size:13px!important;line-height:18px}
      .dsh-codex-reasoning-effort-slider-option:hover,.dsh-codex-reasoning-effort-slider-option:focus-visible{background:var(--dsw-alias-interactive-bg-hover)}
      .dsh-codex-reasoning-effort-slider-option-copy{display:flex;flex:1;flex-direction:column;min-width:0}
      .dsh-codex-reasoning-effort-slider-option-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:18px}
      .dsh-codex-reasoning-effort-slider-option-sub{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:11px;line-height:15px;color:var(--dsw-alias-label-tertiary)}
      /* meta 本身是 flex 容器，名字可以缩（min-width:0 + 省略号），计数 flex:none 永不截断。
   名字必须是 block/inline-block，inline 元素上 text-overflow 不生效。 */
      .dsh-codex-reasoning-effort-slider-option-meta{flex:none;display:flex;align-items:baseline;gap:3px;max-width:42%;min-width:0;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
      .dsh-codex-reasoning-effort-slider-option-meta-name{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .dsh-codex-reasoning-effort-slider-option-meta-count{flex:none;white-space:nowrap}
      .dsh-codex-reasoning-effort-slider-panel-title{flex:1;min-width:0;padding:0 4px;font-size:12px;line-height:28px;font-weight:500;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .dsh-codex-reasoning-effort-slider-check{display:grid;place-items:center;flex:0 0 14px;color:var(--dsw-alias-label-primary)}
      .dsh-codex-reasoning-effort-slider-check svg{width:14px;height:14px}
      .dsh-codex-reasoning-effort-slider-status{padding:8px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px}
      .dsh-codex-reasoning-effort-slider-error{position:absolute;top:7px;left:37px;right:37px;display:flex;align-items:center;gap:4px;padding:3px 5px;max-height:48px;background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-state-error-primary);border-radius:5px;z-index:5}
      .dsh-codex-reasoning-effort-slider-error-text{overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
      .dsh-codex-reasoning-effort-slider-sr{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.dsh-codex-reasoning-effort-slider-bolt{display:block;flex:none;width:14px;height:14px;fill:currentColor}
      .dsh-codex-reasoning-effort-slider-tool.dsh-codex-reasoning-effort-slider-fast{left:7px;opacity:1;pointer-events:auto}
      .dsh-codex-reasoning-effort-slider-fast[data-on=false] .dsh-codex-reasoning-effort-slider-bolt{color:var(--dsw-alias-label-caption);opacity:.55}
      .dsh-codex-reasoning-effort-slider-fast[data-on=true] .dsh-codex-reasoning-effort-slider-bolt{color:#9c4ce3}
            .dsh-codex-reasoning-effort-slider-noeffort{position:absolute;top:65px;left:12px;right:12px;text-align:center;font-size:12px;color:var(--dsw-alias-label-secondary)}
      /* 设置 → 通用：分类方式行。设置页是普通文档流，不能复用手写面板的定位。 */
      /* 对齐官方「设置 → 通用」的行规格（ui-settings-general 的 DeveloperToolsRow.module.css）：
         padding 16px 0、gap 24px、每行自带 0.5px 下边框（末行由 GeneralSection
         的 last-child 规则去掉）。
         少了这条 border-bottom，这一行会和上下行粘连成一片。 */
      /* 下边框不能用 border-bottom：官方 GeneralSection.module.css 有一条
         .section > [data-slot='settings.general.item'] > :last-child { border-bottom:none }
         规则，插件注册进来的根元素永远是这个 slot 的唯一子元素，border 会被它清掉。
         改用 ::after 画 0.5px 线，伪元素不在那条规则的射程内。 */
      .dsh-codex-reasoning-effort-slider-settings-row{position:relative;display:flex;align-items:center;gap:24px;justify-content:space-between;padding:16px 0;font-family:var(--dsw-font-family)}
      .dsh-codex-reasoning-effort-slider-settings-row::after{content:'';position:absolute;left:0;right:0;bottom:0;height:0.5px;background:var(--dsw-alias-border-l2)}
      .dsh-codex-reasoning-effort-slider-settings-copy{flex:1;min-width:0}
      .dsh-codex-reasoning-effort-slider-settings-title{font-size:14px;line-height:22px;color:var(--dsw-alias-label-primary)}
      .dsh-codex-reasoning-effort-slider-settings-desc{margin-top:4px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
      /* 分段控件对齐官方 ui-primitives 的 SegmentedControl：容器 padding 4px + gap 2px
         + radius-md(12px)，段 28px 高 / 13-20 / 500 字重 / 左右 16px / radius-sm(8px)。
         总高 4+28+4=36px，与 PreferenceRow 胶囊的 height:36px 对齐。底轨用
         interactive-bg-hover（官方注释：轨道就是 hover 态那一层，读起来像"位置"
         而不是第二个按钮），选中块用 bg-layer-1 + elevation-soft。 */
      .dsh-codex-reasoning-effort-slider-segmented{display:inline-flex;flex:none;padding:4px;gap:2px;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-interactive-bg-hover)}
      .dsh-codex-reasoning-effort-slider-segment{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;line-height:20px;font-weight:500;height:28px;padding:0 16px;border-radius:var(--dsw-radius-sm);cursor:pointer;white-space:nowrap}
      .dsh-codex-reasoning-effort-slider-segment:hover{color:var(--dsw-alias-label-primary)}
      .dsh-codex-reasoning-effort-slider-segment.active{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);box-shadow:var(--dsw-elevation-soft)}
      .dsh-codex-reasoning-effort-slider-segment:focus-visible{outline:2px solid var(--dsw-focus-ring-color);outline-offset:1px}
      @media (max-width:1023px){.dsh-codex-reasoning-effort-slider-settings-row{flex-direction:column;align-items:stretch;gap:10px}
        .dsh-codex-reasoning-effort-slider-segmented{width:100%}
        .dsh-codex-reasoning-effort-slider-segment{flex:1;padding:10px 12px;font-size:14px}}
      /* 窄屏（H5）：与 dsh-h5-adapter 同一断点。面板位置/宽度由 align() 用 inline
         style 给，这里只管触控尺寸与内部留白。pane 容器带一个含 _portal 的类名
         token：h5-adapter 对 role=menu 有三条规则（132/319/325），其中 319 会把
         非 _portal 的菜单强制成 position:fixed，那样 pane 会脱离弹窗容器、丢掉父级
         高度。319/325 是全部 _portal 出现处，325 只改 max-width/max-height，无害。 */
      @media (max-width:1023px){
        .dsh-codex-reasoning-effort-slider-popup{border-radius:20px}
        .dsh-codex-reasoning-effort-slider-models{padding:6px}
        .dsh-codex-reasoning-effort-slider-search-row{margin:2px 0 6px}
        /* font-size 必须 ≥16px：iOS Safari 对 <16px 的输入框聚焦时会自动放大页面，
           fixed 弹窗随之相对 visualViewport 错位（官方 h5-adapter 对 composer
           textarea 也定了 16px 这条线）。同时清掉 iOS 对 input 的默认外观与内阴影。
           高度改用 padding 撑（官方 ModelSelect.module.css 的 .search 就是
           height:auto + padding:5px 7px）：固定 height 配 UA 默认外观时，文字
           基线会随引擎漂移，看起来像上半部分被切掉。 */
        .dsh-codex-reasoning-effort-slider-search{height:auto;min-height:40px;font-size:16px;padding:8px 36px 8px 10px;
          -webkit-appearance:none;appearance:none;-webkit-box-shadow:none;box-shadow:none}
        .dsh-codex-reasoning-effort-slider-search-clear{width:32px;height:32px;right:6px}
        .dsh-codex-reasoning-effort-slider-menu-back{width:36px;height:36px}
        .dsh-codex-reasoning-effort-slider-menu-back svg{width:18px;height:18px}
        .dsh-codex-reasoning-effort-slider-option{min-height:44px;padding:8px 10px;font-size:15px!important}
        .dsh-codex-reasoning-effort-slider-option-name{line-height:22px}
        .dsh-codex-reasoning-effort-slider-option-sub{font-size:12px;line-height:16px}
        .dsh-codex-reasoning-effort-slider-option-meta{font-size:12px;line-height:18px;max-width:46%}
        .dsh-codex-reasoning-effort-slider-group-heading{padding:8px 10px 4px;font-size:12px;line-height:18px}
        .dsh-codex-reasoning-effort-slider-panel-title{font-size:14px;line-height:36px}
      }
      /* 设置页「推理强度」面板：布局与尺寸照搬官方 ui-permission-presets/PermissionRow.module.css
         与 ui-settings-general/GeneralSection.module.css 的规格。 */
      .dsh-codex-reasoning-effort-slider-panel{display:flex;flex-direction:column;gap:28px;width:100%;min-width:0;padding:8px 0;color:var(--dsw-alias-label-primary)}
      .dsh-codex-reasoning-effort-slider-panel-title-h2{margin:0 0 -4px;font-size:18px;line-height:28px;font-weight:500}
      .dsh-codex-reasoning-effort-slider-panel-group{display:flex;flex-direction:column;gap:10px;min-width:0}
      .dsh-codex-reasoning-effort-slider-panel-grouptitle{margin:0;font-size:13px;line-height:22px;font-weight:500;color:var(--dsw-alias-label-primary)}
      .dsh-codex-reasoning-effort-slider-panel-card{min-width:0;padding:0 16px;border:0.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l2,rgba(0,0,0,.08)));border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-bg-layer-1,#fff))}
      .dsh-codex-reasoning-effort-slider-panel-row{display:flex;align-items:center;gap:8px;padding:16px 0}
      .dsh-codex-reasoning-effort-slider-panel-row:not(:last-child){border-bottom:0.5px solid var(--dsw-alias-border-l2)}
      .dsh-codex-reasoning-effort-slider-panel-rowtext{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;padding-right:48px}
      .dsh-codex-reasoning-effort-slider-panel-rowtitle{font-size:14px;font-weight:400;line-height:22px;color:var(--dsw-alias-label-primary)}
      .dsh-codex-reasoning-effort-slider-panel-rowdesc{font-size:12px;font-weight:400;line-height:18px;color:var(--dsw-alias-label-tertiary)}
      .dsh-codex-reasoning-effort-slider-panel-selector{display:inline-flex;align-items:center;gap:12px;height:36px;padding:0 14px;border:none;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-module-platform,var(--dsw-alias-bg-layer-3,#f5f5f7));font:inherit;font-size:14px;line-height:22px;color:var(--dsw-alias-label-primary);cursor:pointer}
      .dsh-codex-reasoning-effort-slider-panel-selector:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
      .dsh-codex-reasoning-effort-slider-panel-selector:disabled{cursor:default;opacity:.55}
      .dsh-codex-reasoning-effort-slider-panel-selectwrap{position:relative;display:inline-flex}
      .dsh-codex-reasoning-effort-slider-panel-native{appearance:auto;height:36px;padding:0 14px;border:0.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-module-platform,var(--dsw-alias-bg-layer-3));font:inherit;font-size:14px;line-height:22px;color:var(--dsw-alias-label-primary);cursor:pointer}
      .dsh-codex-reasoning-effort-slider-panel-status{display:flex;align-items:center;gap:12px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);min-height:18px}
      .dsh-codex-reasoning-effort-slider-panel-error{color:var(--dsw-alias-state-error-primary)}
      .dsh-codex-reasoning-effort-slider-panel-resetlink{border:0;background:none;padding:0;font:inherit;font-size:12px;color:var(--dsw-alias-label-secondary);cursor:pointer;text-decoration:underline}
      .dsh-codex-reasoning-effort-slider-panel-resetlink:disabled{opacity:.5;cursor:default}
      .dsh-codex-reasoning-effort-slider-panel-selector-label{max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .dsh-codex-reasoning-effort-slider-panel-chips{display:flex;flex-wrap:wrap;gap:6px;padding:12px 16px 4px}
      .dsh-codex-reasoning-effort-slider-panel-chip{display:inline-flex;align-items:center;gap:5px;max-width:100%;padding:4px 10px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:18px;cursor:pointer}
      .dsh-codex-reasoning-effort-slider-panel-chip:hover{background:var(--dsw-alias-interactive-bg-hover)}
      .dsh-codex-reasoning-effort-slider-panel-chip.active{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-secondary)}
      .dsh-codex-reasoning-effort-slider-panel-chip-label{max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .dsh-codex-reasoning-effort-slider-panel-chip-dot{width:5px;height:5px;border-radius:50%;background:var(--dsw-alias-label-tertiary);flex:none}
      .dsh-codex-reasoning-effort-slider-panel-inherit-hint{color:var(--dsw-alias-label-caption,var(--dsw-alias-label-tertiary));font-size:11px}
      @media (max-width:767px){
        .dsh-codex-reasoning-effort-slider-panel-row{flex-direction:column;align-items:stretch;gap:10px}
        .dsh-codex-reasoning-effort-slider-panel-rowtext{padding-right:0}
        .dsh-codex-reasoning-effort-slider-panel-selector{align-self:flex-start}
      }
    `;
    const particleSeeds = [[17,15],[20,12],[28,18],[48,21],[69,23],[95,15],[112,20],      [134,15],[138,24],[150,9],[165,20],[177,10],[190,22],[198,26],[217,15],
      [237,18],[254,12],[275,24],[290,14],[315,20]];
    function icon(name, small = false) {
      const paths = {
        chevron: 'm9 18 6-6-6-6', down: 'm6 9 6 6 6-6',
        reset: 'M3 11a9 9 0 1 1 2.6 7M3 4v7h7',
        check: 'm20 6-11 11-5-5', close: 'M18 6 6 18M6 6l12 12', back: 'm15 18-6-6 6-6',
        model: 'M12 3 3 8l9 5 9-5-9-5ZM3 12l9 5 9-5M3 16l9 5 9-5'
      };
      return h('svg', { className: `dsh-codex-reasoning-effort-slider-icon${small ? ' dsh-codex-reasoning-effort-slider-small' : ''}`, viewBox: '0 0 24 24', 'aria-hidden': true },
        h('path', { d: paths[name] || paths.model }));
    }
    /** 快速模式闪电标：与上游 client-model-select.jsx 的 BoltIcon 同一条 path。 */
    function boltIcon() {
      return h('svg', { className: 'dsh-codex-reasoning-effort-slider-bolt', viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': true },
        h('path', { d: 'M9.58 1.077a.75.75 0 0 1 .405.82L9.165 6h4.085a.75.75 0 0 1 .567 1.241l-6.5 7.5a.75.75 0 0 1-1.302-.638L6.835 10H2.75a.75.75 0 0 1-.567-1.241l6.5-7.5a.75.75 0 0 1 .897-.182Z' }));
    }
    // 官方 ModelSelect 窄屏用的 IconDataOutlineRegular（16×16、fill+stroke 两条 path），
    // 原样搬过来，保证手机模式下面板里那枚图标和官方一致。
    const officialModelPaths = [
      { d: 'M7.8667 0.349609C8.96906 0.349634 10.0601 0.481272 11.0317 0.735352C11.9973 0.987845 12.8453 1.362 13.4644 1.84766C14.0744 2.32629 14.507 2.95539 14.5161 3.69336H14.5171V8.53516C14.0843 8.32076 13.6108 8.17679 13.1108 8.11816C13.1831 7.96848 13.2162 7.82856 13.2163 7.70312V5.76758C12.6269 6.16618 11.8739 6.47995 11.0317 6.7002C10.0602 6.95423 8.96896 7.08494 7.8667 7.08496C6.76461 7.08493 5.67411 6.95415 4.70264 6.7002C3.85994 6.48006 3.10694 6.1662 2.51709 5.76758V7.70312L2.521 7.78418C2.56374 8.19554 2.93361 8.74414 3.91357 9.23145C4.9281 9.73585 6.35004 10.0371 7.8667 10.0371C8.26373 10.0371 8.6543 10.0141 9.03271 9.97461C8.75596 10.3799 8.54664 10.8349 8.42041 11.3232C8.23666 11.3313 8.0518 11.3369 7.8667 11.3369C6.20108 11.3369 4.57025 11.01 3.33447 10.3955C3.04163 10.2499 2.76658 10.0836 2.51709 9.90039V11.6738C2.51728 12.1379 2.88589 12.7556 3.92236 13.292C4.93457 13.8157 6.35342 14.1289 7.8667 14.1289C8.12318 14.1289 8.37694 14.1161 8.62646 14.0986C8.82021 14.5535 9.08999 14.9682 9.41943 15.3271C8.91285 15.3934 8.39149 15.4287 7.8667 15.4287C6.19761 15.4287 4.56379 15.0869 3.32568 14.4463C2.11244 13.8185 1.21649 12.8562 1.21631 11.6738V3.76367C1.21595 3.74853 1.21438 3.733 1.21436 3.71777C1.21436 2.96917 1.65103 2.33053 2.26807 1.84668C2.88747 1.36112 3.73675 0.987685 4.70264 0.735352C5.67413 0.481376 6.76457 0.349636 7.8667 0.349609ZM7.8667 1.65039C6.86269 1.65042 5.88326 1.77028 5.03076 1.99316C4.17183 2.2176 3.50421 2.52956 3.06982 2.87012C2.65043 3.19909 2.52622 3.48898 2.51709 3.69336V3.74414C2.52719 3.94845 2.65185 4.23772 3.06982 4.56543C3.50425 4.90601 4.17172 5.21795 5.03076 5.44238C5.88326 5.66527 6.8627 5.78513 7.8667 5.78516C8.8707 5.78513 9.85015 5.66525 10.7026 5.44238C11.5611 5.21787 12.2286 4.9049 12.6626 4.56445C13.0982 4.22252 13.2163 3.9231 13.2163 3.71777L13.2104 3.63574C13.1818 3.43623 13.044 3.16941 12.6626 2.87012C12.2286 2.52957 11.5614 2.21773 10.7026 1.99316C9.85009 1.77025 8.8708 1.65041 7.8667 1.65039Z', fill: 'currentColor' },
      { d: 'M12.8936 10.0361L13.2061 10.5566C13.2296 10.5959 13.2651 10.6562 13.3027 10.707C13.3469 10.7666 13.4148 10.8431 13.5195 10.9023C13.6244 10.9617 13.725 10.9801 13.7988 10.9873C13.8619 10.9934 13.9318 10.9932 13.9775 10.9932H14.6162L14.8896 11.4502L14.5947 11.9443C14.5698 11.9859 14.5312 12.0483 14.5029 12.1084C14.4781 12.1611 14.4514 12.2312 14.4395 12.3164L14.4326 12.4072L14.4395 12.4971C14.4514 12.5825 14.4781 12.6532 14.5029 12.7061C14.5312 12.7661 14.5689 12.8287 14.5938 12.8701L14.8896 13.3633L14.6162 13.8213H13.9775C13.9318 13.8213 13.8619 13.821 13.7988 13.8271C13.7433 13.8326 13.6728 13.8442 13.5967 13.875L13.5195 13.9121C13.4148 13.9714 13.3469 14.0478 13.3027 14.1074C13.265 14.1583 13.2296 14.2186 13.2061 14.2578L12.8936 14.7783H12.3115L11.999 14.2578C11.9755 14.2186 11.9401 14.1583 11.9023 14.1074C11.8693 14.0628 11.823 14.0083 11.7578 13.959L11.6855 13.9121L11.6074 13.875C11.5316 13.8445 11.4615 13.8325 11.4062 13.8271C11.3432 13.821 11.2733 13.8213 11.2275 13.8213H10.5889L10.3135 13.3633L10.6104 12.8701C10.6352 12.8287 10.6739 12.7661 10.7021 12.7061C10.7352 12.6357 10.7724 12.534 10.7725 12.4072C10.7724 12.2804 10.7352 12.1788 10.7021 12.1084C10.6739 12.0483 10.6353 11.9859 10.6104 11.9443L10.3135 11.4502L10.5889 10.9932H11.2275C11.2733 10.9932 11.3432 10.9934 11.4062 10.9873C11.4801 10.9801 11.5808 10.9616 11.6855 10.9023C11.7903 10.843 11.8582 10.7666 11.9023 10.707C11.94 10.6562 11.9755 10.5959 11.999 10.5566L12.3115 10.0361H12.8936Z', stroke: 'currentColor', strokeMiterlimit: 10 }
    ];
    // 官方 trigger 的下拉箭头（IconChevronDownOutlineRegular：16 viewBox、默认 14px、1px stroke）。
    function officialChevron() {
      return h('svg', {
        className: 'dsh-codex-reasoning-effort-slider-chevron',
        viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none',
        stroke: 'currentColor', strokeWidth: 1, 'aria-hidden': true
      }, h('path', { d: 'M4 6L7.29289 9.29289C7.68342 9.68342 8.31658 9.68342 8.70711 9.29289L12 6' }));
    }
    function officialModelIcon() {
      return h('svg', {
        className: 'dsh-codex-reasoning-effort-slider-official-icon',
        viewBox: '0 0 16 16', width: 16, height: 16, fill: 'none', 'aria-hidden': true
      }, officialModelPaths.map((p, i) => h('path', { key: i, ...p })));
    }
    // dsh-codex-subscription 把「已关闭的模型」存在自己的 preferences 里，只在它
    // 自己的模型菜单里过滤（provider id = openai-codex），不改 model directory。
    // 这里复用它的 remote endpoint 取同一份 disabledModels，保持显示逻辑一致。
    let codexCtx = null;
    const codexHidden = { promise: null, value: [] };
    function loadCodexHiddenModels() {
      if (codexHidden.promise !== null) return codexHidden.promise;
      codexHidden.promise = (async () => {
        try {
          // 懒取：apply 时 connection 可能还没注册，这里按调用时刻再拿一次。
          const rpc = codexCtx?.get?.('connection')?.rpc;
          if (typeof rpc?.call !== 'function') throw new Error('connection not ready');
          const response = await rpc.call('/api', 'codex-subscription/preferences/status', {});
          if (!response?.ok || !Array.isArray(response.value?.disabledModels)) throw new Error('unexpected response');
          codexHidden.value = response.value.disabledModels;
          return codexHidden.value;
        } catch {
          // 连接没就绪 / 没装 codex 插件：清掉缓存，下次打开弹窗再试，别把空结果钉死。
          codexHidden.promise = null;
          return codexHidden.value;
        }
      })();
      return codexHidden.promise;
    }
    // 单例空快照：useSyncExternalStore 要求 getSnapshot 引用稳定，否则无限重渲染。
    const EMPTY_DIRECTORY_SNAPSHOT = Object.freeze({ groups: [], current: null, pending: null });
    function Selector({ directory, load, select, available, locked, t, sessionId, useProjection, useSession, useSessions, teamControls, isModelChild }) {
      const state = useSyncExternalStore(fn => directory.subscribe(fn), () => directory.getSnapshot());
      const [open, setOpen] = useState(false);
      const [present, setPresent] = useState(false);
      const [pane, setPane] = useState('effort');
      // 供应商分类（现状）还是模型分类（去重后先选模型、再选供应商）。
      const grouping = useSyncExternalStore(groupingStore.subscribe, groupingStore.get);
      // 快速模式：宿主订阅插件说了算，本插件只负责显示与切换。
      const codexSpeed = useSyncExternalStore(codexSpeedStore.subscribe, codexSpeedStore.get);
      const narrow = useNarrow();
      // 模型分类模式下，从某一组模型点进 providers 面板时记住这一组。
      const [sourceKey, setSourceKey] = useState(null);
      const [preview, setPreview] = useState(null);
      const [hovered, setHovered] = useState(-1);
      const [dragging, setDragging] = useState(false);
      const [message, setMessage] = useState(false);
      const [error, setError] = useState('');
      const [search, setSearch] = useState('');
      // 组字（IME composition）期间 input 里还没上屏的文本。用拼音输入法时
      // input.value 已经是 "qwen"，但 React 的受控 value 不会跟着变，所以单独
      // 存一份参与过滤——用户不用上屏、也不用切输入法就能看到匹配结果。
      const [composing, setComposing] = useState('');
      const searchRef = useRef(null);
      const [hiddenModels, setHiddenModels] = useState([]);
      const [busy, setBusy] = useState(false);
      // ── 智能体团队协作：无 UI（用户定稿「就默认开启，去掉图标」）。
      // 默认开启主路径在宿主：agent-team 配 defaultEnabled:true，会话创建即写入。
      // 这里只留一次性兜底：根会话投影就绪、从未显式选择过（enabled:false 且零任务）
      // 时补一次 setEnabled(true)；子会话不碰（官方双判据 addressed + listed）。
      const teamMode = useProjection ? useProjection('agentTeam') : undefined;
      const addressedChild = useSession ? useSession(snapshot => snapshot.subagent !== null) : false;
      const listedChild = useSessions ? useSessions(state => state.byId[sessionId]?.origin === 'subagent') : false;
      const teamReady = Boolean(teamControls) && !addressedChild && !listedChild && teamMode !== undefined;
      // 弹窗由 align() 算出：视口内的 left/bottom 与可用最大高度（portal 到 body 后
      // 不再继承 root 上的 CSS 变量，所以位置与高度都走 inline style）。
      const [layout, setLayout] = useState({ left: 12, bottom: 60, maxH: 480, width: 272 });
      const rootRef = useRef(null), popupRef = useRef(null), railRef = useRef(null);
      const canvasRef = useRef(null), burstRef = useRef(null), triggerRef = useRef(null);
      const previewRef = useRef(null), dragRef = useRef(false), dragPointerRef = useRef(null), mountedRef = useRef(true);
      const busyRef = useRef(false);
      const timersRef = useRef([]);
      const latest = useRef({});
      const selection = state.pending || state.current;
      const group = state.groups.find(g => g.id === selection?.provider);
      const model = group?.models.find(m => m.id === selection?.model);
      // 档位来自模型目录，再按「当前模型生效的最高档上限」过滤（模型单独上限 > 全局上限）。
      const effortPrefs = useSyncExternalStore(effortPrefsStore.subscribe, effortPrefsStore.getSnapshot);
      const effectivePrefs = resolveEffectiveEffortPrefs(effortPrefs, selection?.provider, selection?.model, isModelChild);
      const mainCeiling = effectivePrefs.maxEffort;
      const activeDefaultEffort = effectivePrefs.defaultEffort;
      const efforts = filterEffortsByCeiling(model?.reasoning?.efforts, isModelChild ? 'ultra' : mainCeiling);
      const rawSavedEffort = selection?.reasoningEffort;
      const exceedsCap = rawSavedEffort !== undefined && efforts.length > 0
        && !efforts.some(item => item.id === rawSavedEffort)
        && mainCeiling !== 'ultra' && effortRank(rawSavedEffort) > effortRank(mainCeiling);
      const fallbackTarget = preferredEffortForModel(model, activeDefaultEffort, mainCeiling);
      const savedEffort = exceedsCap
        ? efforts[efforts.length - 1]?.id
        : (rawSavedEffort && efforts.some(item => item.id === rawSavedEffort)
          ? rawSavedEffort
          : (fallbackTarget || rawSavedEffort || model?.reasoning?.defaultEffort));
      const displayed = preview || savedEffort;
      const index = Math.max(0, efforts.findIndex(e => e.id === displayed));
      const fraction = efforts.length > 1 ? index / (efforts.length - 1) : 0;
      // 最高档紫色 + 粒子认「当前滑块可见档位的最后一档」（按全局/按模型最高推理档位上限过滤后，
      // 滑块最右端即当前生效的最高档；只剩单档且不可拖动时不触发）。
      const lastEffort = topVisibleEffort(efforts);
      // 最后一档 = 当前最高档，就走紫色 + 粒子那套视觉（刻意设计：不管这档叫 max、high 还是别的）。
      const ultra = lastEffort !== undefined && displayed === lastEffort.id;
      // 快速模式只对订阅插件自己的 provider 生效；能不能开以 host 给的 fastModels 为准。
      const fastOn = codexSpeed.speedMode === 'fast' || codexSpeed.speedMode === 'ultrafast';
      const fastCapable = selection?.provider === 'openai-codex'
        && (codexSpeed.fastModels.includes(selection?.model) || codexSpeed.ultrafastModels.includes(selection?.model));
      const modelName = sourceModelName(group, model, selection?.model || t('choose'));
      // 弹窗第二行「模型名 · 供应商」用：同一个模型名常挂在好几家 provider 下，
      // 只看模型名分不清这次走的是哪家。找不到所属分组（目录没加载 / 没有选择）
      // 时为空串，第二行退回只显示模型名。
      const currentProvider = group ? sourceProviderLabel(group, model) : '';
      const disabled = Boolean(locked || !available);
      const motion = useRef({ speed: 0, from: 0, target: 0, changedAt: 0, travel: 0, burst: 0 });
      latest.current = { open: present, ultra, pane, grouping, sourceKey, narrow };

      useEffect(() => {
        if (available) load();
      }, [available, load]);
      // ── 客户端即时默认档 / 上限同步 ────────────────────────────────────
      // 即便 host 还没重启（仍是旧 index.js），也能做到：
      //   ① 打开滑块看到的就是默认档（而非从上次选择/配置继承来的 max）；
      //   ② 当前档位高于「最高推理档位」时，自动压回上限内（发消息前已落进 session 选择）。
      // 约束：每个会话最多自动写一次；用户在本地手动选过档位后绝不再抢改。
      const modelSelectionProjection = useProjection ? useProjection('modelSelection') : undefined;
      // 追踪「当前会话 + 路由」：新会话首次进入、或切换模型（路由变化）时允许自动同步一次；
      // 用户在滑块里手动选档（非插件自己写的目标档）后锁定，绝不再抢改。
      const autoStateRef = useRef({ sessionId: null, routeKey: '', done: false, lastAutoEff: undefined });
      useEffect(() => {
        if (autoStateRef.current.sessionId !== sessionId) {
          autoStateRef.current = { sessionId, routeKey: '', done: false, lastAutoEff: undefined };
        }
        if (!available || disabled || isModelChild || !selection || !model) return;
        if (!model.reasoning?.efforts?.length) return;
        const routeKey = `${selection.provider}/${selection.model}`;
        const currentEff = selection.reasoningEffort;
        const cappedEff = filterEffortsByCeiling(model.reasoning.efforts, mainCeiling);
        const exceedsCapNow = currentEff !== undefined && mainCeiling !== 'ultra'
          && effortRank(currentEff) > effortRank(mainCeiling) && cappedEff.length > 0;

        // 用户手动在滑块里选了档（currentEff 变化且既不是上次自动写入的值）：
        // 标记本次挂载不再自动改档（但下方 chooseEffort 也负责锁闩，双保险）。
        if (autoStateRef.current.routeKey === routeKey && autoStateRef.current.done
          && currentEff !== autoStateRef.current.lastAutoEff && !exceedsCapNow) return;

        const routeChanged = autoStateRef.current.routeKey !== routeKey;
        if (autoStateRef.current.done && !routeChanged) {
          // 同一路由下：只在超上限需要压回时才动作。
          if (!exceedsCapNow) return;
        }
        const lastUsed = modelSelectionProjection?.lastUsed ?? null;
        // 换模型（routeChanged）视为对新路由应用默认档；同会话首次未跑过请求也算 untouched。
        const shouldApplyDefaultNow = !autoStateRef.current.done || routeChanged
          ? (routeChanged || modelSelectionProjection === undefined || lastUsed === null)
          : false;
        const targetDefault = shouldApplyDefaultNow ? preferredEffortForModel(model, activeDefaultEffort, mainCeiling) : undefined;

        let nextEff = currentEff;
        if (targetDefault !== undefined && targetDefault !== currentEff) {
          nextEff = targetDefault;
        } else if (exceedsCapNow) {
          nextEff = cappedEff[cappedEff.length - 1].id;
        }
        autoStateRef.current = { sessionId, routeKey, done: true, lastAutoEff: nextEff };
        if (nextEff === undefined || nextEff === currentEff) return;
        void select({ ...selection, reasoningEffort: nextEff }).catch(() => { /* 失败静默：滑块照常可手选 */ });
      }, [available, disabled, isModelChild, sessionId, selection?.provider, selection?.model, selection?.reasoningEffort, model?.id, model?.reasoning?.defaultEffort, activeDefaultEffort, mainCeiling, modelSelectionProjection?.lastUsed, select]);
      // 面板每次打开都刷新一次：模型目录与速度设置都可能被别处改过。
      useEffect(() => {
        if (open) void codexSpeedStore.load();
      }, [open]);
      useEffect(() => {
        if (!open) return;
        let alive = true;
        loadCodexHiddenModels().then(models => { if (alive) setHiddenModels(models); });
        return () => { alive = false; };
      }, [open]);
      // 客户端兜底：宿主 agent-team 已配 defaultEnabled:true（agent/created 时写入，
      // 早于第一轮组装），正常到不了这里；只兜「配置生效前就已激活、还没发过消息」
      // 的根会话。一次性闩：无论成败只试一次 —— 用户随后显式关闭（投影同样是
      // enabled:false + 零任务，客户端无法与默认态区分）不会被再次强行打开。
      const teamAutoRef = useRef(false);
      useEffect(() => {
        if (!teamReady || !teamControls || teamAutoRef.current) return;
        if (teamMode.enabled !== false) { teamAutoRef.current = true; return; }
        if (Array.isArray(teamMode.tasks) && teamMode.tasks.length > 0) { teamAutoRef.current = true; return; }
        teamAutoRef.current = true;
        void teamControls.set(true).catch(() => { /* 失败静默：不影响选择器本身 */ });
      }, [teamReady, teamMode, teamControls]);
      // 分类方式在设置里被改掉（或搜索把当前组过滤掉）时，二级面板的锚点会失效：
      // 退回到模型列表，避免停在一个空面板上。
      useEffect(() => {
        if (grouping !== 'model' && pane === 'providers') { setSourceKey(null); setPane('models'); }
      }, [grouping, pane]);
      useLayoutEffect(() => {
        if (open) {
          setPresent(true);
          return;
        }
        const timer = setTimeout(() => setPresent(false), 180);
        return () => clearTimeout(timer);
      }, [open]);
      useEffect(() => {
        mountedRef.current = true;
        return () => {
          mountedRef.current = false;
          timersRef.current.forEach(clearTimeout);
        };
      }, []);
      function enterUltra() {
        timersRef.current.forEach(clearTimeout);
        setMessage(true);
        timersRef.current = [
          setTimeout(() => { motion.current.burst = performance.now(); }, 220),
          setTimeout(() => { if (mountedRef.current) setMessage(false); }, 1800)
        ];
      }
      function showEffort(id) {
        const before = previewRef.current || savedEffort;
        previewRef.current = id;
        setPreview(id);
        const top = lastEffort?.id;
        if (top !== undefined && id === top && before !== top) enterUltra();
        else if (top === undefined || id !== top) {
          timersRef.current.forEach(clearTimeout);
          motion.current.burst = 0;
          setMessage(false);
        }
      }
      async function commit(next) {
        if (disabled || busyRef.current || !next) return;
        busyRef.current = true;
        setBusy(true);
        setError('');
        try {
          const result = await select(next);
          if (result && !result.ok) throw new Error(result.error?.message || t('failed'));
          if (result === undefined) throw new Error(t('unavailable'));
          return true;
        } catch (cause) {
          if (mountedRef.current) setError(cause.message || t('failed'));
        } finally {
          busyRef.current = false;
          if (mountedRef.current) {
            setBusy(false);
            setPreview(null);
            previewRef.current = null;
          }
        }
      }
      function chooseEffort(id) {
        if (!selection || disabled || busyRef.current || !efforts.some(e => e.id === id)) return;
        // 用户手动点滑块后，本次挂载不再自动注入默认档（仅保留硬上限由 host 执行）。
        autoStateRef.current.done = true;
        showEffort(id);
        // 与官方席位一致：提交成功后收起菜单。
        if (id !== savedEffort) void commit({ ...selection, reasoningEffort: id }).then(ok => { if (ok) close(); });
        else { previewRef.current = null; setPreview(null); close(); }
      }
      function close() {
        discardDrag();
        setOpen(false);
        triggerRef.current?.focus({ preventScroll: true });
      }
      useLayoutEffect(() => {
        if (!open) return;
        let layoutFrame = 0;
        function outside(event) {
          const inside = rootRef.current?.contains(event.target) || popupRef.current?.contains(event.target);
          if (!inside) close();
        }
        function escape(event) {
          if (event.key !== 'Escape') return;
          event.preventDefault();
          event.stopPropagation();
          // 逐层退：providers → models → effort → 关闭。
          if (latest.current.pane === 'providers') setPane('models');
          else if (latest.current.pane === 'models') setPane('effort');
          else close();
        }
        function align() {
          const trigger = triggerRef.current?.getBoundingClientRect();
          if (!trigger) return;
          // 窄屏：与 dsh-h5-adapter 的底部菜单口径一致，占满左右留白 12px。
          // 直接读断点而不是 latest.current：align 在 useLayoutEffect 里跑，
          // latest.current 要到下一次渲染才更新，读它会拿到上一轮的窄屏状态。
          const narrowNow = isNarrow();
          const width = narrowNow ? Math.max(240, innerWidth - 24) : Math.min(272, innerWidth - 24);
          const left = narrowNow
            ? Math.max(12, Math.min(12, innerWidth - width - 12))
            : Math.max(12, Math.min((trigger.left + trigger.right - width) / 2, innerWidth - width - 12));
          const bottom = Math.max(12, innerHeight - trigger.top + 8);
          // 上限 = 视口顶部留 12px（和官方菜单 fitsViewport 的口径一致），
          // 内容超出时列表自己滚，不再把顶部顶出屏幕。窄屏放宽到 60dvh。
          const ceiling = narrowNow ? Math.min(innerHeight * 0.6, 560) : 360;
          const maxH = Math.max(120, Math.min(ceiling, innerHeight - bottom - 12));
          setLayout(prev => (prev.left === left && prev.bottom === bottom && prev.maxH === maxH && prev.width === width
            ? prev : { left, bottom, maxH, width }));
        }
        function resized() {
          cancelAnimationFrame(layoutFrame);
          const until = performance.now() + 500;
          function settle() {
            align();
            if (performance.now() < until) layoutFrame = requestAnimationFrame(settle);
          }
          layoutFrame = requestAnimationFrame(settle);
        }
        document.addEventListener('pointerdown', outside);
        document.addEventListener('keydown', escape, true);
        window.addEventListener('resize', resized);
        document.addEventListener('scroll', align, true);
        align();
        return () => {
          document.removeEventListener('pointerdown', outside);
          document.removeEventListener('keydown', escape, true);
          window.removeEventListener('resize', resized);
          document.removeEventListener('scroll', align, true);
          cancelAnimationFrame(layoutFrame);
        };
      }, [open, narrow]);
      useEffect(() => {
        if (!present || pane !== 'effort') return;
        let frame = 0, last = 0, width = 248;
        const rail = railRef.current, canvas = canvasRef.current, burst = burstRef.current;
        if (!rail || !canvas || !burst) return;
        const ctx = canvas.getContext('2d'), bctx = burst.getContext('2d');
        const observer = new ResizeObserver(entries => {
          width = entries[0].contentRect.width || 248;
          canvas.width = Math.round(width * 2);
          rail.style.setProperty('--dsh-codex-reasoning-effort-slider-rail-width', `${width}px`);
        });
        observer.observe(rail);
        function draw(time) {
          const delta = last ? Math.min(time - last, 50) / 1000 : 0;
          last = time;
          const current = latest.current;
          const m = motion.current;
          const target = current.ultra ? 1 : 0;
          if (target !== m.target) {
            m.from = m.speed; m.target = target; m.changedAt = time;
          }
          const p = Math.min(1, Math.max(0, (time - m.changedAt) / (m.target ? 600 : 750)));
          m.speed = m.from + (m.target - m.from) * p * p * (3 - 2 * p);
          if (current.ultra) m.travel += delta * m.speed;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          bctx.clearRect(0, 0, 144, 144);
          if (current.open) {
            const t = time / 1000, speed = current.ultra ? m.speed : 0;
            particleSeeds.forEach(([px, py], i) => {
              const phase = i * 2.39;
              const offset = current.ultra ? m.travel * (145 + i % 6 * 17) : 0;
              const x = ((px / 346 * width - offset + Math.sin(t * 9 + phase) * .7 * (1 - speed)) % width + width) % width;
              const y = (py + Math.cos(t * 10 + phase) * .55 * (1 - speed) + Math.sin(t * 1.3 + phase) * .8 * speed) * 26 / 36;
              const idle = .55 + .3 * (.5 + .5 * Math.sin(t * 1.1 + phase));
              const moving = .3 + .45 * (.5 + .5 * Math.sin(t * 2.4 + phase));
              const radius = (i % 7 === 0 ? 2.1 : i % 4 === 0 ? 1.55 : 1.1) * 26 / 36;
              ctx.beginPath(); ctx.arc(x * 2, y * 2, radius * 2, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(255,255,255,${idle + (moving - idle) * speed})`; ctx.fill();
            });
            if (m.burst && time - m.burst < 520) {
              const age = (time - m.burst) / 1000;
              for (let i = 0; i < 22; i++) {
                const angle = i * 2.399 + .18;
                const x = 72 + Math.cos(angle) * (43 + (48 + i % 5 * 12) * age * 2);
                const y = 72 + Math.sin(angle) * (43 + (48 + i % 4 * 10) * age * 2);
                bctx.beginPath(); bctx.arc(x, y, (i % 6 === 0 ? 2.3 : 1.35) * 2 * (1 - age), 0, Math.PI * 2);
                bctx.fillStyle = `rgba(165,107,233,${.7 * (1 - age / .52)})`; bctx.fill();
              }
            }
          }
          frame = requestAnimationFrame(draw);
        }
        frame = requestAnimationFrame(draw);
        return () => { cancelAnimationFrame(frame); observer.disconnect(); };
      }, [efforts.length, pane, present]);
      function nearest(event) {
        const box = railRef.current.getBoundingClientRect();
        return Math.round(Math.max(0, Math.min(1, (event.clientX - box.left - 15) / (box.width - 30))) * (efforts.length - 1));
      }
      function pointerDown(event) {
        if (busyRef.current || disabled || efforts.length < 2) return;
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = true;
        dragPointerRef.current = event.pointerId;
        setDragging(true); setHovered(-1);
        showEffort(efforts[nearest(event)].id);
      }
      function pointerMove(event) {
        if (dragRef.current && event.pointerId === dragPointerRef.current) {
          showEffort(efforts[nearest(event)].id);
        } else {
          const i = nearest(event), box = railRef.current.getBoundingClientRect();
          const tickX = box.left + 15 + i / Math.max(1, efforts.length - 1) * (box.width - 30);
          setHovered(Math.abs(event.clientX - tickX) < 10 && i !== index ? i : -1);
        }
      }
      function finish(event) {
        if (!dragRef.current || event.pointerId !== dragPointerRef.current) return;
        const next = previewRef.current;
        dragRef.current = false;
        dragPointerRef.current = null;
        setDragging(false);
        chooseEffort(next);
      }
      function discardDrag() {
        if (!dragRef.current) return;
        dragRef.current = false;
        dragPointerRef.current = null;
        setDragging(false);
        previewRef.current = null;
        setPreview(null);
        timersRef.current.forEach(clearTimeout);
        motion.current.burst = 0;
        setMessage(false);
      }
      function keyDown(event) {
        let next = index;
        if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next++;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next--;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = efforts.length - 1;
        else return;
        event.preventDefault();
        chooseEffort(efforts[Math.max(0, Math.min(efforts.length - 1, next))]?.id);
      }
      // 窄屏（H5）：选完模型后不要把弹窗关掉，否则用户没有机会调思考强度；
      // 桌面保持原行为（选完即关）。
      function h5Narrow() {
        try { return window.matchMedia('(max-width:1023px)').matches; } catch (e) { return false; }
      }
      function chooseModel(provider, nextModel) {
        if (disabled || busyRef.current) return;
        const same = selection?.provider === provider && selection?.model === nextModel.id;
        // 切模型时：若新模型支持当前档位（且未超上限）则保留；否则落到「默认推理档位」解析出的档位。
        const targetEffPrefs = resolveEffectiveEffortPrefs(effortPrefs, provider, nextModel.id, isModelChild);
        const targetCap = targetEffPrefs.maxEffort;
        const targetAllowed = filterEffortsByCeiling(nextModel.reasoning?.efforts, targetCap);
        const keep = (same ? savedEffort : rawSavedEffort);
        const id = (keep && targetAllowed.some(e => e.id === keep))
          ? keep
          : preferredEffortForModel(nextModel, targetEffPrefs.defaultEffort, targetCap);
        setPane('effort');
        timersRef.current.forEach(clearTimeout);
        motion.current.burst = 0;
        setMessage(false);
        void commit({ provider, model: nextModel.id, ...(id ? { reasoningEffort: id } : {}) }).then(ok => { if (ok && !h5Narrow()) close(); });
      }
      function modelKeyDown(event) {
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
        // 只在当前 pane 里找行：三个 pane 同时挂在 DOM 上（隐藏的用 inert），
        // 跨 pane 查询会把焦点扔到看不见的行上。
        const scope = event.currentTarget;
        const options = [...scope.querySelectorAll('.dsh-codex-reasoning-effort-slider-option:not(:disabled)')];
        if (!options.length) return;
        event.preventDefault();
        const active = options.indexOf(document.activeElement);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1
          : (active + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
        options[next].focus({ preventScroll: true });
        options[next].scrollIntoView({ block: 'nearest' });
      }
      const classes = `dsh-codex-reasoning-effort-slider-popup${!open ? ' closed' : ''}${ultra ? ' ultra' : ''}${message ? ' message' : ''}`;
      const status = error || state.error || '';
      // 档位文案按模型目录里的实际 name 取，目录没给才回落到本地兜底表。
      // 会话里的 reasoningEffort 可能不在「当前可见档位」里，两种来源：
      //   · 订阅插件那边的「可用推理强度」把它摘掉了（那就是不要它，这边自然不该出现）；
      //   · agent-default-model 的 reasoningEffort（如 ultra）被别的模型继承下来。
      // 无论哪种，都不能把不在 efforts 里的档名照原样显示出去，否则摘掉的档会从
      // 文案里漏回来。回落到目录里真实存在的档：先找模型默认档，再退到当前索引那一档。
      const fallbackEffort = efforts.find(e => e.id === (preferredEffortForModel(model, activeDefaultEffort, mainCeiling))) || efforts[index];
      const currentLabel = effortName(efforts.find(e => e.id === displayed) || fallbackEffort, state.retainedEffort);
      const triggerLabel = effortName(efforts.find(e => e.id === savedEffort) || fallbackEffort, state.retainedEffort);
      const modelCount = state.groups.reduce((count, provider) => count + provider.models.length, 0);
      // 组字期间用 composing（完整 input value，含已上屏部分），否则用 search。
      const needle = (composing || search).trim().toLowerCase();
      // 官方口径：模型总数 > 4 才给搜索框。
      const showSearch = modelCount > 4;
      const hidden = new Set(hiddenModels);
      const filteredGroups = state.groups
        .map(provider => ({ ...provider, models: provider.models
          // codex：模型在它自己的 preferences 里被关掉，目录里仍存在，需要按 id 剔除。
          .filter(model => !(provider.id === 'openai-codex' && hidden.has(model.id)))
          // 通用兜底：目录自己标了不可用/缺失配置的模型不展示（opencode-go 的
          // listModels 已按 modelVisibility 过滤，这两项只是字段存在时生效）。
          .filter(model => model.deprecated !== true && model.configurationMissing !== true)
          .filter(model => !needle || (model.name || model.id || '').toLowerCase().includes(needle)) }))
        .filter(provider => provider.models.length > 0);

      // ── 模型分类：跨供应商按归一键去重 ──────────────────────────────
      // 一组 = 同一个模型在不同供应商下的若干条目。顺序沿用目录顺序（先出现的
      // 供应商先占位），所以「常用 provider 排在前面」这件事自然保留。
      // 每组的 label 取第一个来源的 name 去掉 ` · 倍率` 尾巴；倍率不丢，它仍在
      // providers 面板里逐行显示。
      const mergedGroups = [];
      if (grouping === 'model') {
        filteredGroups.forEach(provider => {
          provider.models.forEach(model => {
            const key = modelKey(model);
            // 用 sameModel 找已有组，而不是按 key 查表：判据有两级（name 相等，或
            // id 相等且 name 未带修饰前缀），单一 key 表达不了。
            // 目录规模是几十条，线性查找足够；不做索引是为了同一份判据只有一个来源。
            let entry = mergedGroups.find(candidate => sameModel(candidate.representative, model));
            if (entry === undefined) {
              entry = { key, name: baseModelName(model.name, model.id), representative: model, sources: [] };
              mergedGroups.push(entry);
            }
            entry.sources.push({ provider, model });
          });
        });
        // 大系列相邻：GPT 的不同版本及 Sol/Terra、DeepSeek 的 V3/V4 等都放在一起。
        // 按「大系列的首次出现序」重排，系列内保留目录原有的相对顺序（稳定排序）。
        // 此处只调整行的位置，不改变模型去重、供应商来源或当前选择。
        const familyRank = new Map();
        mergedGroups.forEach(entry => {
          const family = familyKey(entry.key);
          if (!familyRank.has(family)) familyRank.set(family, familyRank.size);
        });
        mergedGroups.sort((a, b) => {
          const fa = familyRank.get(familyKey(a.key));
          const fb = familyRank.get(familyKey(b.key));
          return fa === fb ? 0 : fa - fb;
        });
      }
      const mergedVisible = mergedGroups.reduce((count, entry) => count + entry.sources.length, 0);
      const visibleModels = grouping === 'model' ? mergedGroups.length : mergedVisible;
      // 模型分类里，当前选中的那一条属于哪一组（用于勾选与「N 个来源」）。
      // 分组键已经不唯一（sameModel 有两级判据），所以这里不能拿 key 比，
      // 改成问「选中项与哪一组的任一来源是同一个模型」。命中不了（比如搜索过滤
      // 掉了那条）就退化成按 key 兜底，保持原来的可见性。
      const currentEntry = selection === undefined || selection === null
        ? null
        : mergedGroups.find(entry => entry.sources.some(source =>
          source.provider.id === selection.provider && source.model.id === selection.model))
          ?? mergedGroups.find(entry => entry.key === modelKey(model ?? { id: selection.model }))
          ?? null;
      const currentKey = currentEntry === null ? null : currentEntry.key;
      const sourceEntry = sourceKey === null ? null : mergedGroups.find(entry => entry.key === sourceKey) || null;
      // 锚点没了（搜索过滤掉 / 分类切换）：providers 面板不该空着显示。
      const sourceLost = pane === 'providers' && sourceEntry === null;
      const rowHeight = narrow ? 44 : 34;
      // 固定开销 = 面板上下 padding + 搜索/返回行（含 margin）：
      // PC = 8 + (28 + 5) = 41；H5 = 12 + (36 + 8) = 56（窄屏 CSS 把这两处都放大了）。
      const chromeHeight = narrow ? 56 : 41;
      // 固定开销 + 每组 22(分组标题) + 每行 rowHeight + 空状态 rowHeight
      const menuHeight = chromeHeight + Math.max(1, visibleModels) * rowHeight
        + (grouping === 'model' ? 0 : filteredGroups.length * 22) + (visibleModels ? 0 : rowHeight);
      // 模型分类模式下的二级面板：同一个模型的若干供应商来源。倍率（provider
      // 拼进 name 的 ` · x0.51`）原样显示在这里，用户选的就是这一行。
      const providerRows = sourceEntry === null ? [] : sourceEntry.sources;
      // providers 行是双行（通道名 + 模型名/倍率），实际高度比单行行高出一截：
      // PC = 18(name) + 15(sub) + 10(上下 padding) = 43；H5 = 22 + 16 + 16 = 54。
      // 按单行 rowHeight 算会把弹窗压矮、裁掉末行（2 通道 PC 109 vs 实际 127）。
      const providerRowHeight = narrow ? 54 : 43;
      const providerHeight = chromeHeight + Math.max(1, providerRows.length) * providerRowHeight;
      const providersView = h('div', { className: `dsh-codex-reasoning-effort-slider-pane dsh-codex-reasoning-effort-slider-models dsh-codex-reasoning-effort-slider-menu_portal${pane !== 'providers' || sourceLost ? ' hidden' : ''}`,
        role: 'menu', 'aria-label': t('provider'), inert: pane !== 'providers' || sourceLost ? '' : undefined, onKeyDown: modelKeyDown },
        h('div', { className: 'dsh-codex-reasoning-effort-slider-search-row' },
          h('div', { className: 'dsh-codex-reasoning-effort-slider-panel-title', title: sourceEntry?.name ?? '' },
            sourceEntry?.name ?? t('provider')),
          h('button', { className: 'dsh-codex-reasoning-effort-slider-menu-back', type: 'button', role: 'menuitem',
            'aria-label': t('back'), title: t('back'), onClick: () => setPane('models') }, icon('back', true))),
        h('div', { className: 'dsh-codex-reasoning-effort-slider-models-scroll' },
          ...providerRows.map(({ provider, model: option }) => {
            const active = selection?.provider === provider.id && selection?.model === option.id;
            const rowProviderName = sourceProviderLabel(provider, option);
            const rowModelName = sourceModelName(provider, option, option.id);
            return h('button', {
              key: `${provider.id}/${option.id}`, className: 'dsh-codex-reasoning-effort-slider-option', role: 'menuitemradio',
              'aria-checked': active, title: `${rowProviderName} / ${rowModelName}`, disabled: busy,
              onClick: () => chooseModel(provider.id, option)
            }, h('span', { className: 'dsh-codex-reasoning-effort-slider-option-copy' },
              h('span', { className: 'dsh-codex-reasoning-effort-slider-option-name' }, rowProviderName),
              h('span', { className: 'dsh-codex-reasoning-effort-slider-option-sub' }, rowModelName)),
            h('span', { className: 'dsh-codex-reasoning-effort-slider-check' }, active ? icon('check', true) : null));
          }),
          !providerRows.length ? h('div', { className: 'dsh-codex-reasoning-effort-slider-status' },
            state.status === 'loading' ? t('loading') : t('empty')) : null));
      const modelsView = h('div', { className: `dsh-codex-reasoning-effort-slider-pane dsh-codex-reasoning-effort-slider-models dsh-codex-reasoning-effort-slider-menu_portal${pane !== 'models' && !sourceLost ? ' hidden' : ''}`,
        role: 'menu', 'aria-label': t('model'), inert: pane !== 'models' && !sourceLost ? '' : undefined, onKeyDown: modelKeyDown },
        // 没有标题栏：搜索框与返回按钮同一行，返回固定在行尾。
        h('div', { className: 'dsh-codex-reasoning-effort-slider-search-row' },
          showSearch ? h('div', { className: 'dsh-codex-reasoning-effort-slider-search-field' },
            h('input', { ref: searchRef, className: 'dsh-codex-reasoning-effort-slider-search', type: 'search', role: 'searchbox',
              'aria-label': t('search'), placeholder: t('search'), readOnly: busy,
              // 非受控：组字期间 setComposing 会重渲染，受控 value 会把拼音打回旧值。
              // 内容由 search state 驱动，清除按钮与 compositionend 手动同步 DOM。
              defaultValue: search,
              // 提示浏览器这是英文/代码向输入；桌面端输入法切换管不了（Web 无此 API），
              // 但关掉自动大写/纠错/拼写检查，避免它把模型名当自然语言改。
              lang: 'en', autoCapitalize: 'off', autoCorrect: 'off', autoComplete: 'off', spellCheck: false,
              onChange: event => setSearch(event.target.value),
              onCompositionStart: event => setComposing(event.currentTarget.value || ''),
              onCompositionUpdate: event => setComposing(event.currentTarget.value || ''),
              onCompositionEnd: event => {
                // 组字结束：把上屏后的完整 value 同步进 search，再释放组字缓冲。
                setComposing('');
                setSearch(event.currentTarget.value || '');
              },
              // 取消组字（Esc / 失焦）时部分浏览器不发 compositionend，兜底清掉，
              // 否则 composing 会永久残留、过滤结果一直错位。
              onBlur: () => setComposing('') }),
            (search !== '' || composing !== '') ? h('button', { className: 'dsh-codex-reasoning-effort-slider-search-clear', type: 'button',
              'aria-label': t('clear'), disabled: busy,
              onClick: () => {
                setSearch('');
                setComposing('');
                if (searchRef.current !== null) { searchRef.current.value = ''; searchRef.current.focus({ preventScroll: true }); }
              } }, icon('close', true)) : null) : null,
          h('button', { className: 'dsh-codex-reasoning-effort-slider-menu-back', type: 'button', role: 'menuitem',
            'aria-label': t('back'), title: t('back'), onClick: () => setPane('effort') }, icon('back', true))),
        // 标题与搜索固定，只有分组列表滚动；模型很多时不会把顶部顶出屏幕。
        h('div', { className: 'dsh-codex-reasoning-effort-slider-models-scroll' },
          // 模型分类：一行一个去重后的模型；多来源的行点进去选供应商，
          // 单来源直接提交（省一次点击，行为与供应商分类一致）。
          grouping === 'model'
            ? mergedGroups.map(entry => {
              const single = entry.sources.length === 1;
              // 按「当前选中项是否属于这一组」判断，不能比 key：合并后的组里
              // 各来源的 key 可能不同（`xiaomi/mimo-v2.6-pro` 与 `mimo-v2.6-pro`）。
              const active = currentEntry === entry;
              // 右侧固定显示「这条路由实际会用哪个供应商」：
              //   ① 该组正是当前选中的模型 → 显示当前那条的 provider（最有用，
              //      换模型前就知道会走谁）；
              //   ② 否则 → 显示组内第一个来源，也就是点一下会默认选中的那个。
              // 多来源时补一个 +N，表示还有几条备选路由；悬停 title 列出全部。
              const picked = entry.sources.find(source =>
                selection?.provider === source.provider.id && selection?.model === source.model.id)
                ?? entry.sources[0];
              const providerName = sourceProviderLabel(picked.provider, picked.model);
              const spare = entry.sources.length - 1;
              const metaTitle = entry.sources
                .map(source => sourceProviderLabel(source.provider, source.model)).join(' · ');
              return h('button', {
                key: entry.key, className: 'dsh-codex-reasoning-effort-slider-option', role: 'menuitemradio',
                'aria-checked': active, title: entry.name, disabled: busy,
                onClick: () => {
                  if (single) { const only = entry.sources[0]; chooseModel(only.provider.id, only.model); return; }
                  setSourceKey(entry.key);
                  setPane('providers');
                }
              }, h('span', { className: 'dsh-codex-reasoning-effort-slider-option-copy' },
                h('span', { className: 'dsh-codex-reasoning-effort-slider-option-name' }, entry.name)),
              // 名字与计数分开两个元素：名字可以被省略号截断，`+N` 必须始终可见。
              // 放在同一个 span 里时，长名字（"XD Pool（国内版）"）会连 +N 一起被吃掉，
              // 看起来就像「有多个来源却没显示数字」。
              h('span', { className: 'dsh-codex-reasoning-effort-slider-option-meta', title: metaTitle },
                h('span', { className: 'dsh-codex-reasoning-effort-slider-option-meta-name' }, providerName),
                spare > 0
                  ? h('span', { className: 'dsh-codex-reasoning-effort-slider-option-meta-count' }, `+${spare}`)
                  : null),
              h('span', { className: 'dsh-codex-reasoning-effort-slider-check' }, active ? icon('check', true) : null));
            })
            : filteredGroups.map(provider => h('section', { key: provider.id, className: 'dsh-codex-reasoning-effort-slider-group' },
              h('div', { className: 'dsh-codex-reasoning-effort-slider-group-heading' }, providerLabel(provider)),
              ...provider.models.map(option => h('button', {
                key: option.id, className: 'dsh-codex-reasoning-effort-slider-option', role: 'menuitemradio',
                'aria-checked': selection?.provider === provider.id && selection?.model === option.id,
                title: option.name, disabled: busy, onClick: () => chooseModel(provider.id, option)
              }, h('span', { className: 'dsh-codex-reasoning-effort-slider-option-copy' },
                h('span', { className: 'dsh-codex-reasoning-effort-slider-option-name' }, option.name)),
              h('span', { className: 'dsh-codex-reasoning-effort-slider-check' },
                selection?.provider === provider.id && selection?.model === option.id ? icon('check', true) : null))))),
          !visibleModels ? h('div', { className: 'dsh-codex-reasoning-effort-slider-status' },
            state.status === 'loading' ? t('loading') : (needle ? t('searchEmpty') : t('empty'))) : null));
      ensureStyles();
      return h('div', { className: 'dsh-codex-reasoning-effort-slider-root', ref: rootRef, 'data-dsh-codex-reasoning-effort-slider-session': true },
        h('button', { className: `dsh-codex-reasoning-effort-slider-trigger${lastEffort !== undefined && savedEffort === lastEffort.id ? ' ultra' : ''}`, ref: triggerRef, disabled,
          'aria-label': `${modelName} ${triggerLabel}`, 'aria-expanded': open, 'aria-haspopup': 'dialog', 'aria-busy': busy,
          onClick: () => {
            if (open) close();
            else { setPane(model ? 'effort' : 'models'); setOpen(true); load(); }
          }
        },
        h('span', { className: 'dsh-codex-reasoning-effort-slider-compact' }, officialModelIcon()),
        h('span', { className: 'dsh-codex-reasoning-effort-slider-caption' }, modelName,
          triggerLabel ? h('span', { className: 'dsh-codex-reasoning-effort-slider-trigger-effort' }, ` ${triggerLabel}`) : null), officialChevron()),
        // portal 到 body：脱离 composerSeat 的层叠上下文（见文件头 createPortal 注释）。
        // 键盘与外部点击由已有的 document 级监听处理（escape / outside），
        // 方向键由各 pane 自己的 modelKeyDown 处理，这里不再重复挂处理器。
        createPortal(h('div', {
          className: 'dsh-codex-reasoning-effort-slider-portal',
        }, h('section', { className: classes, ref: popupRef, role: 'dialog', 'aria-label': pane === 'effort' ? t('effort') : t('model'),
          'aria-hidden': !open, inert: !open ? '' : undefined,
          // 位置与高度由 align() 按视口算好，模型再多也只滚列表、不会顶出屏幕。
          style: { left: `${layout.left}px`, bottom: `${layout.bottom}px`, width: narrow ? `${layout.width}px` : undefined,
            height: `${Math.min(pane === 'providers' ? providerHeight : pane === 'models' ? menuHeight : 104, layout.maxH)}px` } },
          modelsView,
          providersView,
          h('div', { className: `dsh-codex-reasoning-effort-slider-pane dsh-codex-reasoning-effort-slider-main${pane !== 'effort' ? ' hidden' : ''}`, inert: pane !== 'effort' ? '' : undefined },
            h('button', { className: 'dsh-codex-reasoning-effort-slider-model-link', onClick: () => setPane('models'), 'aria-label': t('model'),
              // 悬停给完整路由：第二行太窄被省略号截断时，在这里能看全。
              title: currentProvider ? `${currentProvider} / ${modelName}` : modelName },
              h('span', { className: 'dsh-codex-reasoning-effort-slider-heading' }, currentLabel || t('choose'), icon('chevron', true)),
              h('span', { className: 'dsh-codex-reasoning-effort-slider-model' },
                h('span', { className: 'dsh-codex-reasoning-effort-slider-model-name' }, modelName),
                // 没有供应商就整个节点不渲染（不是渲染空 span），否则空 span 会占住 flex 的 gap。
                currentProvider ? h('span', { className: 'dsh-codex-reasoning-effort-slider-model-provider' }, `· ${currentProvider}`) : null)),
            h('div', { className: 'dsh-codex-reasoning-effort-slider-warning' }, h('span', null, t('warning'))),
            // 快速模式：官方弹窗把它画在左上角，与右侧 reset 对称；只在当前模型支持时出现。
            fastCapable ? h('button', {
              className: 'dsh-codex-reasoning-effort-slider-tool dsh-codex-reasoning-effort-slider-fast',
              'data-on': fastOn ? 'true' : 'false',
              'aria-label': t('fast'), 'aria-pressed': fastOn, title: t('fastHint'),
              disabled: busy,
              onClick: () => { void codexSpeedStore.setFast(!fastOn); }
            }, boltIcon()) : null,
            h('button', { className: 'dsh-codex-reasoning-effort-slider-tool dsh-codex-reasoning-effort-slider-reset', disabled: busy || !model?.reasoning || efforts.length === 0, 'aria-label': t('reset'),
              onClick: () => { chooseEffort(preferredEffortForModel(model, activeDefaultEffort, mainCeiling) || efforts[0]?.id); }
            }, icon('reset'), h('span', { className: 'dsh-codex-reasoning-effort-slider-tooltip', role: 'tooltip' }, t('reset'))),
            efforts.length ? h('div', { className: `dsh-codex-reasoning-effort-slider-rail${dragging ? ' dragging' : ''}`, ref: railRef,
              style: { '--dsh-codex-reasoning-effort-slider-pos': fraction }, role: 'slider', tabIndex: 0,
              'aria-label': t('effort'), 'aria-valuemin': 0, 'aria-valuemax': efforts.length - 1,
              'aria-valuenow': index, 'aria-valuetext': currentLabel, 'aria-disabled': busy || disabled,
              onPointerDown: pointerDown, onPointerMove: pointerMove, onPointerUp: finish,
              onPointerCancel: finish, onLostPointerCapture: finish,
              onPointerLeave: () => setHovered(-1), onKeyDown: keyDown
            }, h('div', { className: `dsh-codex-reasoning-effort-slider-fill${fraction > 0 ? '' : ' empty'}` }),
            ...efforts.map((effort, i) => h('i', { key: effort.id,
              className: `dsh-codex-reasoning-effort-slider-dot${i <= index ? ' passed' : ''}${i < index ? ' covered' : ''}${hovered === i ? ' hovered' : ''}`,
              style: { '--dsh-codex-reasoning-effort-slider-tick': efforts.length > 1 ? i / (efforts.length - 1) : 0 } })),
            h('div', { className: 'dsh-codex-reasoning-effort-slider-sparks' }, h('canvas', { ref: canvasRef, className: 'dsh-codex-reasoning-effort-slider-particles', width: 496, height: 52 })),
            h('div', { className: 'dsh-codex-reasoning-effort-slider-knob' }), h('canvas', { ref: burstRef, className: 'dsh-codex-reasoning-effort-slider-burst', width: 144, height: 144 }))
              : h('div', { className: 'dsh-codex-reasoning-effort-slider-noeffort' }, t('unsupported'))),
          // conversation.input.model.options 只在 children 表里声明、**不渲染**：
          // 声明是给第三方探测用的（dsh-codex-subscription 3.2.x 的
          // registerLegacyModelPicker 看到席位 children 带 options 槽就会把它的
          // 「速度/输出详略」行注册进来，指望席位像官方 ModelSelect 一样渲染）。
          // 本插件是紧凑自绘面板，没有那些行的位置；渲染会把它们叠在滑块上
          // （2026-11-20 实测串台）。codex 的速度已有左上角闪电按钮覆盖，
          // 输出详略在它自己的设置页可调，这里不承接。

          busy ? h('div', { className: 'dsh-codex-reasoning-effort-slider-sr', role: 'status' }, t('busy')) : null,
          status ? h('div', { className: 'dsh-codex-reasoning-effort-slider-status dsh-codex-reasoning-effort-slider-error', role: 'alert' },
            h('span', { className: 'dsh-codex-reasoning-effort-slider-error-text', title: status }, status),
            h('button', { className: 'dsh-codex-reasoning-effort-slider-menu-back', 'aria-label': t('retry'), title: t('retry'),
              onClick: () => { setError(''); load(); } }, icon('reset', true))) : null)),
        document.body));
    }
    /**
     * 「设置 → 通用」里的分类方式开关。两个选项用分段按钮而不是 Switch：
     * 「供应商分类 / 模型分类」是二选一，不是开/关。
     *
     * 不依赖官方 SegmentedControl 的 CSS Module 哈希类名，用行内样式画，理由与
     * 本插件其它部分一致：client bundle 里拿不到稳定类名。
     * @returns {any} React 元素
     */
    function GroupingRow({ t }) {
      const grouping = useSyncExternalStore(groupingStore.subscribe, groupingStore.get);
      const options = [
        { id: 'provider', label: t('groupingProvider') },
        { id: 'model', label: t('groupingModel') }
      ];
      ensureStyles();
      return h('div', { className: 'dsh-codex-reasoning-effort-slider-settings-row' },
        h('div', { className: 'dsh-codex-reasoning-effort-slider-settings-copy' },
          h('div', { className: 'dsh-codex-reasoning-effort-slider-settings-title' }, t('groupingTitle')),
          h('div', { className: 'dsh-codex-reasoning-effort-slider-settings-desc' }, t('groupingDesc'))),
        h('div', { className: 'dsh-codex-reasoning-effort-slider-segmented', role: 'radiogroup', 'aria-label': t('groupingTitle') },
          ...options.map(option => {
            const active = grouping === option.id;
            return h('button', {
              key: option.id, type: 'button', role: 'radio', 'aria-checked': active,
              className: `dsh-codex-reasoning-effort-slider-segment${active ? ' active' : ''}`,
              onClick: () => { groupingStore.set(option.id); }
            }, option.label);
          })));
    }

    // ── 官方风格「推理强度」独立设置面板（settings.section）─────────────────
    // 宿主条目 id（= profile patch 里的行 id，configForms 按它寻址命名空间）。
    const HOST_ENTRY_ID = 'dsh-codex-reasoning-effort-slider';
    const SECTION_ID = 'dsh-codex-effort-reasoning';
    const SECTION_MODULE = '@jipika/dsh-codex-effort-slider';
    /** 官方平台预置模块 @deepseek-ai/dsh-client-ui-primitives 的引用（apply 内懒取，失败回落原生控件）。 */
    let uiPrim = null;

    const EFFORT_LABEL_ZH = {
      off: '关闭 (Off)', minimal: '极简 (Minimal)', low: '低 (Low)', medium: '中 (Medium)',
      high: '高 (High)', xhigh: '超高 (XHigh)', max: '最高 (Max)', ultra: '极致 (Ultra)'
    };
    const EFFORT_LABEL_EN = {
      off: 'Off', minimal: 'Minimal', low: 'Low', medium: 'Medium',
      high: 'High', xhigh: 'XHigh', max: 'Max', ultra: 'Ultra'
    };
    function isZhLocale(t) {
      try {
        const s = t('panelTitle');
        return typeof s === 'string' && /[\u4e00-\u9fff]/.test(s);
      } catch (e) { return true; }
    }
    function effortOptionLabel(id, zh) {
      return (zh ? EFFORT_LABEL_ZH : EFFORT_LABEL_EN)[id] || id;
    }

    /**
     * 单行：左侧标题 + 说明，右侧官方 Menu 胶囊选择器（对齐 PermissionRow）。
     * 选择即写（form.set），无需额外保存按钮，也不会丢 revision。
     */
    function EffortSelectRow({ field, title, desc, value, options, disabled, t, onPick }) {
      const [open, setOpen] = useState(false);
      const selected = options.find(option => option.id === value) || options[0];
      const label = selected ? selected.label : value;
      const MenuComp = uiPrim && typeof uiPrim.Menu === 'function' ? uiPrim.Menu : null;
      const Chevron = uiPrim && uiPrim.IconChevronDownOutlineRegular;
      const menuBody = MenuComp
        ? h(MenuComp, {
            open, onClose: () => setOpen(false), portal: true, align: 'end',
            items: options.map(option => ({ id: option.id, label: option.label })),
            selectedId: value,
            onSelect: id => { setOpen(false); if (id !== value) onPick(field, id); },
            anchor: h('button', {
              type: 'button', className: 'dsh-codex-reasoning-effort-slider-panel-selector',
              'aria-haspopup': 'menu', 'aria-expanded': open, 'aria-label': title,
              disabled,
              onClick: () => setOpen(v => !v)
            }, h('span', null, label),
              Chevron
                ? h(Chevron, { size: 14 })
                : icon('down', true))
          })
        : h('span', { className: 'dsh-codex-reasoning-effort-slider-panel-selectwrap' },
            h('select', {
              className: 'dsh-codex-reasoning-effort-slider-panel-native', 'aria-label': title,
              value, disabled,
              onChange: event => onPick(field, event.target.value)
            }, ...options.map(option => h('option', { key: option.id, value: option.id }, option.label))));
      return h('div', { className: 'dsh-codex-reasoning-effort-slider-panel-row' },
        h('div', { className: 'dsh-codex-reasoning-effort-slider-panel-rowtext' },
          h('div', { className: 'dsh-codex-reasoning-effort-slider-panel-rowtitle' }, title),
          h('div', { className: 'dsh-codex-reasoning-effort-slider-panel-rowdesc' }, desc)),
        menuBody);
    }

    /** 全量模型目录（供设置面板的模型选择器使用）：由可选子 fiber 的 remote.models.catalog 提供。 */
    const modelCatalogStore = (function () {
      let state = { status: 'idle', groups: [], error: '', canLoad: false };
      let loader = null;
      let inflight = null;
      const listeners = new Set();
      function setState(patch) {
        const next = { ...state, ...patch };
        if (next.status === state.status && next.groups === state.groups
          && next.error === state.error && next.canLoad === state.canLoad) return;
        state = next;
        listeners.forEach(fn => { try { fn(); } catch (e) { /* ignore */ } });
      }
      function load(force = false) {
        if (!loader) return Promise.resolve(state);
        if (!force && state.status === 'ready') return Promise.resolve(state);
        if (inflight) return inflight;
        setState({ status: 'loading', error: '' });
        inflight = Promise.resolve()
          .then(() => loader())
          .then(groups => {
            setState({ status: 'ready', groups: Array.isArray(groups) ? groups : [], error: '', canLoad: true });
            return state;
          })
          .catch(err => {
            setState({ status: 'error', error: err instanceof Error ? err.message : String(err), canLoad: true });
            return state;
          })
          .finally(() => { inflight = null; });
        return inflight;
      }
      return {
        setLoader(nextLoader) {
          loader = nextLoader;
          setState({ canLoad: Boolean(loader) });
          if (loader && state.status === 'idle') void load(true);
        },
        load,
        getSnapshot: () => state,
        subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; }
      };
    })();

    function routeOverrideKey(provider, model) {
      return `${provider}/${model}`;
    }
    /** 给 Menu 用的无歧义 option id（两段各自 URI 编码，首段斜杠可安全切分）。 */
    function menuModelId(provider, model) {
      return `${encodeURIComponent(provider)}/${encodeURIComponent(model)}`;
    }

    /**
     * 「模型选择器」下拉：复用官方 Menu（内置搜索框、分组 label、滚动高度上限）。
     * 支持原生 select 兜底（Menu 不可用时）。
     */
    function ModelPickerField({ t, candidates, selectedKey, onSelect, disabled }) {
      const [open, setOpen] = useState(false);
      const [query, setQuery] = useState('');
      const MenuComp = uiPrim && typeof uiPrim.Menu === 'function' ? uiPrim.Menu : null;
      const Chevron = uiPrim && uiPrim.IconChevronDownOutlineRegular;
      const selected = candidates.find(c => c.key === selectedKey);
      const label = selected ? `${selected.modelName} · ${selected.providerName}` : t('pickModelPlaceholder');

      const needle = query.trim().toLowerCase();
      const matched = candidates.filter(c =>
        !needle || c.modelName.toLowerCase().includes(needle) || c.model.toLowerCase().includes(needle)
        || c.provider.toLowerCase().includes(needle) || c.providerName.toLowerCase().includes(needle));
      const byId = new Map(matched.map(c => [c.menuId, c]));
      const items = [{ id: '__none__', label: t('pickModelPlaceholder') }];
      const seenProviders = new Set();
      for (const c of matched) {
        if (seenProviders.has(c.provider)) continue;
        seenProviders.add(c.provider);
        const groupModels = matched.filter(m => m.provider === c.provider);
        items.push({ type: 'label', id: `p:${c.provider}`, text: c.providerName || c.provider });
        for (const m of groupModels) {
          items.push({ id: m.menuId, label: m.modelName + (m.hasOverride ? ` · ${t('overrideBadge')}` : '') });
        }
      }
      const body = MenuComp
        ? h(MenuComp, {
            open, onClose: () => { setOpen(false); setQuery(''); }, portal: true, align: 'end',
            items, selectedId: selected ? selected.menuId : '__none__',
            minWidthFromAnchor: true, maxVisibleRows: 10,
            search: {
              label: t('searchModel'), value: query, onChange: setQuery, emptyMessage: t('searchEmptyModel')
            },
            onSelect: menuId => {
              setOpen(false); setQuery('');
              if (menuId === '__none__') { onSelect(''); return; }
              const target = byId.get(menuId);
              if (target) onSelect(target.key);
            },
            anchor: h('button', {
              type: 'button', className: 'dsh-codex-reasoning-effort-slider-panel-selector',
              'aria-haspopup': 'menu', 'aria-expanded': open, 'aria-label': t('pickModelTitle'),
              disabled: disabled || candidates.length === 0,
              onClick: () => { setOpen(v => !v); setQuery(''); }
            },
              h('span', { className: 'dsh-codex-reasoning-effort-slider-panel-selector-label', title: selected ? `${selected.provider}/${selected.model}` : label }, label),
              Chevron ? h(Chevron, { size: 14 }) : icon('down', true))
          })
        : h('select', {
            className: 'dsh-codex-reasoning-effort-slider-panel-native', 'aria-label': t('pickModelTitle'),
            value: selectedKey || '', disabled: disabled || candidates.length === 0,
            onChange: event => onSelect(event.target.value)
          },
            h('option', { value: '' }, t('pickModelPlaceholder')),
            ...candidates.map(c => h('option', { key: c.key, value: c.key }, `${c.modelName} · ${c.providerName}`)));
      return h('div', { className: 'dsh-codex-reasoning-effort-slider-panel-row' },
        h('div', { className: 'dsh-codex-reasoning-effort-slider-panel-rowtext' },
          h('div', { className: 'dsh-codex-reasoning-effort-slider-panel-rowtitle' }, t('pickModelTitle')),
          h('div', { className: 'dsh-codex-reasoning-effort-slider-panel-rowdesc' }, t('pickModelDesc'))),
        body);
    }

    /**
     * 「按模型单独设置」分组卡片：模型选择器 + 已配置模型 chips + 两行覆盖设置。
     */
    function PerModelOverridesGroup({ t, zh, view, disabled }) {
      const catalog = useSyncExternalStore(modelCatalogStore.subscribe, modelCatalogStore.getSnapshot);
      const overrides = normalizeModelOverrides(view.value.modelOverrides);
      const overrideKeys = Object.keys(overrides);

      // 构建选择器候选：目录分组顺序 + 已设置但暂时不在目录里的历史路由（排在「已单独设置」组）。
      const candidates = [];
      const knownKeys = new Set();
      for (const group of catalog.groups) {
        if (!group || !Array.isArray(group.models)) continue;
        for (const m of group.models) {
          if (!m || !m.id) continue;
          const key = routeOverrideKey(group.id, m.id);
          knownKeys.add(key);
          candidates.push({
            key, menuId: menuModelId(group.id, m.id),
            provider: group.id, model: m.id,
            modelName: baseModelName(m.name, m.id),
            providerName: sourceProviderLabel(group, m) || group.id,
            reasoning: m.reasoning,
            hasOverride: Object.prototype.hasOwnProperty.call(overrides, key)
          });
        }
      }
      for (const key of overrideKeys) {
        if (knownKeys.has(key)) continue;
        candidates.push({
          key, menuId: key, provider: key, model: '',
          modelName: key, providerName: t('overrideBadge'),
          reasoning: undefined, hasOverride: true, unavailable: true
        });
      }

      const [selectedKey, setSelectedKey] = useState('');
      // 首次候选就绪后默认选中：已有单独设置的模型优先，其次目录第一个模型。
      useEffect(() => {
        if (selectedKey && candidates.some(c => c.key === selectedKey)) return;
        if (candidates.length === 0) return;
        setSelectedKey(overrideKeys[0] || candidates[0].key);
      }, [candidates.length, overrideKeys.join('|')]);

      const selectedCandidate = candidates.find(c => c.key === selectedKey);
      const currentOverride = selectedKey && overrides[selectedKey]
        ? overrides[selectedKey] : { maxEffort: 'inherit', defaultEffort: 'inherit' };

      // 档位选项按该模型支持的档位生成，避免给出模型根本不认识的档位；模型未知时退回全量列表。
      const catalogEfforts = Array.isArray(selectedCandidate?.reasoning?.efforts)
        ? selectedCandidate.reasoning.efforts.map(e => e.id).filter(Boolean) : [];
      const modelEffortIds = catalogEfforts.length > 0 ? catalogEfforts : EFFORT_ORDER;
      const globalMaxLabel = view.value.maxEffort === 'ultra'
        ? t('noLimit') : effortOptionLabel(view.value.maxEffort, zh);
      const globalDefaultLabel = view.value.defaultEffort === 'model'
        ? t('followModel') : effortOptionLabel(view.value.defaultEffort, zh);
      const inheritText = label => `${t('inheritGlobal')}（${label}）`;

      const maxOptions = [
        { id: 'inherit', label: inheritText(globalMaxLabel) },
        ...modelEffortIds.map(id => ({
          id,
          label: id === 'ultra' ? (zh ? `不限制 (${effortOptionLabel('ultra', zh)})` : 'Unlimited (ultra)') : effortOptionLabel(id, zh)
        }))
      ];
      const defaultOptions = [
        { id: 'inherit', label: inheritText(globalDefaultLabel) },
        { id: 'model', label: t('followModel') },
        ...modelEffortIds.map(id => ({ id, label: effortOptionLabel(id, zh) }))
      ];

      const hasOverride = Boolean(selectedKey && overrides[selectedKey]);
      return h('section', { className: 'dsh-codex-reasoning-effort-slider-panel-group', 'aria-label': t('perModelGroupTitle') },
        h('h3', { className: 'dsh-codex-reasoning-effort-slider-panel-grouptitle' }, t('perModelGroupTitle')),
        h('div', { className: 'dsh-codex-reasoning-effort-slider-panel-card' },
          h(ModelPickerField, {
            t, candidates, selectedKey, disabled: disabled || !view.writable,
            onSelect: key => setSelectedKey(key)
          }),
          catalog.status === 'loading' || (catalog.status === 'idle' && catalog.canLoad)
            ? h('div', { className: 'dsh-codex-reasoning-effort-slider-panel-status', style: { padding: '0 16px 12px' } }, t('loadingModels'))
            : null,
          catalog.status === 'error'
            ? h('div', { className: 'dsh-codex-reasoning-effort-slider-panel-status', role: 'alert', style: { padding: '0 16px 12px' } },
                h('span', { className: 'dsh-codex-reasoning-effort-slider-panel-error' }, t('modelsLoadFailed')),
                h('button', {
                  type: 'button', className: 'dsh-codex-reasoning-effort-slider-panel-resetlink',
                  onClick: () => { void modelCatalogStore.load(true); }
                }, t('retryModels')))
            : null,
          overrideKeys.length > 0
            ? h('div', { className: 'dsh-codex-reasoning-effort-slider-panel-chips', role: 'group', 'aria-label': t('modelGroupConfigured') },
                ...overrideKeys.map(key => {
                  const c = candidates.find(item => item.key === key);
                  const label = c ? c.modelName : key;
                  const active = key === selectedKey;
                  return h('button', {
                    key, type: 'button', title: key,
                    className: `dsh-codex-reasoning-effort-slider-panel-chip${active ? ' active' : ''}`,
                    'aria-pressed': active,
                    onClick: () => setSelectedKey(key)
                  }, h('span', { className: 'dsh-codex-reasoning-effort-slider-panel-chip-label' }, label),
                    active ? icon('check', true) : null);
                }))
            : null,
          selectedCandidate
            ? h(React.Fragment, null,
                h(EffortSelectRow, {
                  field: 'maxEffort', title: t('maxEffortTitle'),
                  desc: `${t('modelRouteLabel')}：${selectedCandidate.provider}${selectedCandidate.model ? `/${selectedCandidate.model}` : ''}`,
                  value: currentOverride.maxEffort, options: maxOptions, disabled: disabled || !selectedKey, t,
                  onPick: (field, next) => view.setModelOverride(selectedKey, { [field]: next })
                }),
                h(EffortSelectRow, {
                  field: 'defaultEffort', title: t('defaultEffortTitle'),
                  desc: t('perModelDesc'),
                  value: currentOverride.defaultEffort, options: defaultOptions, disabled: disabled || !selectedKey, t,
                  onPick: (field, next) => view.setModelOverride(selectedKey, { [field]: next })
                }),
                hasOverride
                  ? h('div', { className: 'dsh-codex-reasoning-effort-slider-panel-row' },
                      h('div', { className: 'dsh-codex-reasoning-effort-slider-panel-rowtext' },
                        h('div', { className: 'dsh-codex-reasoning-effort-slider-panel-rowdesc' }, t('overrideBadge'))),
                      h('button', {
                        type: 'button', className: 'dsh-codex-reasoning-effort-slider-panel-resetlink',
                        disabled: disabled, onClick: () => view.clearModelOverride(selectedKey)
                      }, t('clearModelOverride')))
                  : null)
            : h('div', { className: 'dsh-codex-reasoning-effort-slider-panel-status', style: { padding: '0 16px 16px' } },
                catalog.status === 'error' ? '' : t('loadingModels'))));
    }

    /**
     * 设置页主体：官方 section → group → card → row 四层结构（对齐 GeneralSection）。
     * 同时会被 `settings.section`（设置左侧导航）与插件管理页的 `settings.section.view`
     * （`module` 匹配行/包时自动认领）渲染。
     */
    function ReasoningPanel({ t: ownerT }) {
      const t = typeof ownerT === 'function' ? ownerT : key => key;
      const view = useEffortSettingsView();
      ensureStyles();
      const zh = isZhLocale(t);
      const { value, writable, busy, failed, savedTick, mode } = view;
      const disabled = !writable || busy;
      const defaultEffort = normalizeDefaultSetting(value.defaultEffort);
      const maxEffort = normalizeEffortSetting(value.maxEffort, 'ultra');
      const subagentMaxEffort = normalizeEffortSetting(value.subagentMaxEffort, 'ultra');

      const ceilingOptions = EFFORT_ORDER.map(id => ({ id, label: effortOptionLabel(id, zh) }));
      const limitOptions = [
        ...EFFORT_ORDER.filter(id => id !== 'ultra').map(id => ({ id, label: effortOptionLabel(id, zh) })),
        { id: 'ultra', label: zh ? `不限制 (${effortOptionLabel('ultra', zh)})` : 'Unlimited (ultra)' }
      ];
      const defaultOptions = [
        { id: 'model', label: t('followModel') },
        ...ceilingOptions
      ];
      const defaultAboveCap = defaultEffort !== 'model' && maxEffort !== 'ultra'
        && EFFORT_ORDER.indexOf(defaultEffort) > EFFORT_ORDER.indexOf(maxEffort);
      const showReset = defaultEffort !== 'model' || maxEffort !== 'ultra' || subagentMaxEffort !== 'ultra'
        || Object.keys(normalizeModelOverrides(value.modelOverrides)).length > 0;

      let statusText = '';
      if (failed) statusText = t('panelSaveFailed');
      else if (busy) statusText = t('panelSaving');
      else if (savedTick) statusText = mode === 'host' ? t('panelSaved') : (zh ? '已应用到选择器' : 'Applied to model picker');
      else if (defaultAboveCap) {
        statusText = zh ? '提示：默认档位高于最高档位，实际会按最高档位封顶生效。' : 'Note: default effort exceeds maximum effort; the maximum cap applies.';
      } else if (mode === 'local') {
        statusText = zh
          ? '已即时作用于模型选择器。重启一次 DSH 后自动转入全局配置，启用后台强制限流与新会话自动默认档位。'
          : 'Applied to the model picker now. Restart DSH once to persist globally and enforce ceilings in the Host.';
      }

      return h('div', { className: 'dsh-codex-reasoning-effort-slider-panel' },
        h('h2', { className: 'dsh-codex-reasoning-effort-slider-panel-title-h2' }, t('panelTitle')),
        h('section', { className: 'dsh-codex-reasoning-effort-slider-panel-group', 'aria-label': t('groupTitle') },
          h('h3', { className: 'dsh-codex-reasoning-effort-slider-panel-grouptitle' }, t('groupTitle')),
          h('div', { className: 'dsh-codex-reasoning-effort-slider-panel-card' },
            h(EffortSelectRow, {
              field: 'maxEffort', title: t('maxEffortTitle'), desc: t('maxEffortDesc'),
              value: maxEffort, options: limitOptions, disabled, t,
              onPick: (field, next) => view.set(field, next)
            }),
            h(EffortSelectRow, {
              field: 'defaultEffort', title: t('defaultEffortTitle'), desc: t('defaultEffortDesc'),
              value: defaultEffort, options: defaultOptions, disabled, t,
              onPick: (field, next) => view.set(field, next)
            }),
            h(EffortSelectRow, {
              field: 'subagentMaxEffort', title: t('subagentMaxEffortTitle'), desc: t('subagentMaxEffortDesc'),
              value: subagentMaxEffort, options: limitOptions, disabled, t,
              onPick: (field, next) => view.set(field, next)
            }))),
        // 第二组：按模型单独设置（带模型选择器）。
        h(PerModelOverridesGroup, { t, zh, view, disabled }),
        // 整个面板统一的状态提示与「恢复默认」。
        h('div', {
          className: 'dsh-codex-reasoning-effort-slider-panel-status',
          role: failed ? 'alert' : 'status',
          style: { justifyContent: 'space-between', marginTop: -18 }
        },
          h('span', failed ? { className: 'dsh-codex-reasoning-effort-slider-panel-error' } : null, statusText),
          showReset && !disabled ? h('button', {
            type: 'button', className: 'dsh-codex-reasoning-effort-slider-panel-resetlink',
            onClick: () => view.resetAll()
          }, t('panelResetRow')) : null));
    }

    /** 设置左侧导航的图标：优先官方 IconSlidersTwoOutlineMedium，拿不到用自绘三线滑块 SVG。 */
    function ReasoningNavIcon({ size = 16, active }) {
      const Icon = uiPrim && uiPrim.IconSlidersTwoOutlineMedium;
      if (Icon) return h(Icon, { size });
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M2 4.5h12M2 8h12M2 11.5h12', stroke: 'currentColor', 'stroke-width': 1.3, 'stroke-linecap': 'round' }),
        h('circle', { cx: 10.5, cy: 4.5, r: 1.8, fill: active ? 'var(--dsw-alias-label-primary)' : 'var(--dsw-alias-bg-layer-1)', stroke: 'currentColor', 'stroke-width': 1.3 }),
        h('circle', { cx: 5.5, cy: 8, r: 1.8, fill: active ? 'var(--dsw-alias-label-primary)' : 'var(--dsw-alias-bg-layer-1)', stroke: 'currentColor', 'stroke-width': 1.3 }),
        h('circle', { cx: 9, cy: 11.5, r: 1.8, fill: active ? 'var(--dsw-alias-label-primary)' : 'var(--dsw-alias-bg-layer-1)', stroke: 'currentColor', 'stroke-width': 1.3 }));
    }

    return {
      // 只声明真正用到的服务。原来的 remote / remote.session 是从上游模板抄来的硬依赖，
      // 全文件一次都没用过（RPC 走 ctx.get('connection') 惰性取）；而 cordis 的插件级
      // inject 是「全部就绪才 apply」，remote.session 在插件重载 / 冷启动早期常不就绪，
      // apply 就永挂 → conversation.input.model 槽压根没注册 → 官方 ModelSelect
      // （priority 0）独占渲染，表现就是「我的选择器没了、还是官方」。
      // remote / remote.session 不是可选项：宿主 ModelDirectoryResolver 的方法是在
      // 「调用方 ctx」的 inject 守卫下执行的（service.ts: service methods run behind the
      // caller-ctx tracker），少声明一个就报 cannot get property "remote.session" without inject。
      // remote.agentTeams：团队默认开启兜底的命名空间（官方 ui-agent-team 同款声明），
      // 未挂载时 seat inject 里 try/catch 兜住，选择器照常渲染。
      inject: ['slots', 'modelDirectories', 'sessions', 'locale', 'remote', 'remote.session', 'remote.agentTeams', 'connection'],
      apply(ctx) {
        codexCtx = ctx;
        // 跨插件只读/写订阅插件的 preferences，不复制它的状态机。
        codexRpc = ctx.get?.('connection')?.rpc ?? null;
        // 官方平台预置组件懒加载：包缺失时仅影响下拉样式（回落原生 select），
        // 绝不在模块顶层抛错导致 web boot 失败。
        try { uiPrim = require('@deepseek-ai/dsh-client-ui-primitives'); } catch (e) { uiPrim = null; }
        ensureStyles();
        ctx.effect(() => ctx.locale.register(NS, { zh, en }));
        // 「推理强度」设置面板立即注册进官方 settings.section（左侧导航「模型」下方），
        // 同时在插件管理页按 module 归属显示「配置」入口。
        // configForms 通过可选子 fiber 懒接入：接入前先用本地暂存驱动滑块，接入后自动同步/迁移。
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: SECTION_ID,
          order: 12,
          label: () => ctx.locale.bind(NS)('panelNav'),
          locale: NS,
          module: SECTION_MODULE
        }, ReasoningPanel));
        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: SECTION_ID,
          order: 12
        }, ReasoningNavIcon));
        // 先把本地暂存读进 store 并订阅，保证设置面板与选择器立即可用。
        effortPrefsStore.attach();
        ctx.effect(() => () => { effortPrefsStore.detach(); effortConfigForm = null; }, 'dsh-codex-reasoning-effort-slider: prefs cleanup');
        ctx.inject(['configForms'], sub => {
          sub.effect(() => {
            effortConfigForm = sub.configForms.get(HOST_ENTRY_ID);
            effortPrefsStore.rebind();
            return undefined;
          }, 'dsh-codex-reasoning-effort-slider: configForms bridge');
        });
        // 模型选择器的全量目录：通过可选子 fiber 拿 remote.models.catalog()，
        // 声明在子 fiber 内不拖慢主滑块插件激活；订阅 llm/adapters-updated 自动刷新。
        ctx.inject(['remote', 'remote.models'], sub => {
          sub.effect(() => {
            const modelsApi = sub.remote?.models;
            const catalogFn = modelsApi?.catalog;
            if (typeof catalogFn !== 'function') return undefined;
            modelCatalogStore.setLoader(async () => {
              const response = await catalogFn.call(modelsApi);
              if (!response?.ok) throw new Error(response?.error?.message || 'models.catalog failed');
              return response.value?.groups || [];
            });
            let off = null;
            try {
              off = sub.remote.$on?.('llm/adapters-updated', () => {
                if (modelCatalogStore.getSnapshot().status === 'ready') void modelCatalogStore.load(true);
              });
            } catch (e) { /* ignore */ }
            return () => {
              modelCatalogStore.setLoader(null);
              if (typeof off === 'function') { try { off(); } catch (e) { /* ignore */ } }
            };
          }, 'dsh-codex-reasoning-effort-slider: model catalog for settings');
        });
        // 设置 → 通用：分类方式。order 32 紧跟 vision-model(31)，不挤占官方行。
        ctx.slots.inject('settings.general.item', () => ctx.slots.register({
          name: 'settings.general.item',
          id: 'model-picker-grouping',
          order: 32,
          locale: NS
        }, GroupingRow));
        // 「可用推理强度」的可视设置已搬到 dsh-codex-subscription 的「模型」页
        // （由 patch-codex-subscription-available-efforts.cjs 注入），这里只保留读取。
        ctx.slots.inject('conversation.input.model', () => ctx.slots.register({
          name: 'conversation.input.model',
          locale: NS,
          // 本地适配（2026-10-20）：官方 ModelSelect 以默认 0 注册同一 cell，
          // 同 priority 二次注册会抛错；-20 保证本插件 shadow 官方席位（最低者渲染），
          // 且压过 dsh-codex-subscription 的 -10 —— 那个插件同样注册本槽，-1 会被它遮住。
          priority: -20,
          // 与官方 ModelSelect 同款嵌套子槽声明（rc.5 seat children 表）：
          // 官方席位被 shadow 后其 children 声明不生效，这里自己声明，
          // 否则贡献者往未声明槽注册会 throw。**两个子槽都只声明、不渲染**：
          // 本插件是紧凑自绘面板（模型名/徽标走自绘 trigger，菜单没有附加行的位置）。
          // 声明的作用是让第三方探测到「席位支持子槽」而不去抢整个席位 ——
          // dsh-codex-subscription 3.2.x 看到 children.options 是 list 就只注册
          // 菜单行（不渲染=不可见，正合需求；渲染会叠在滑块上，2026-11-20 实测串台），
          // 看不到时会以 priority -1 注册整个 legacy 选择器来抢位。
          children: {
            'conversation.input.model.label': { kind: 'single', scope: 'session', inline: true },
            'conversation.input.model.options': { kind: 'list', scope: 'session' }
          },
          inject(sessionId) {
            // 宿主在 sessions.scope / binding 还没解析时会 throw（resolved no scope / no binding）。
            // 那个异常抛在注入回调里会打断整条注入链、把槽位让给官方 ModelSelect，所以兜住。
            // 注意 getSnapshot 必须返回稳定引用：每次 new 一个字面量会让 useSyncExternalStore
            // 认为状态一直在变，触发 React #185（Maximum update depth exceeded）。
            const available = ctx.sessions.subagentAddress(sessionId) === undefined;
            // 团队默认开启兜底的写路径：与官方 mount.ts 的 selectTeamMode 相同 ——
            // remote.agentTeams.setEnabled(sessionId, enabled)，ok 返回 null，否则返回错误文案。
            // ⚠️ 必须走 ctx.remote.agentTeams 属性路径，不能 ctx.get('remote')?.agentTeams：
            // cordis Service tracker 带 associate:'remote'，属性访问会转成
            // `remote.agentTeams` 服务解析、吃调用方 inject 守卫；而 reflect.get('remote')
            // 是「without the inject requirement」的旁路，从它上面拿子命名空间会绕过
            // 声明检查（cordis reflect.ts / utils.ts createTraceable）。本插件 inject
            // 已显式声明 remote.agentTeams，服务未挂载时这里 throw、由 catch 兜成 null。
            let teamControls = null;
            try {
              const agentTeams = ctx.remote.agentTeams;
              if (agentTeams && typeof agentTeams.setEnabled === 'function') {
                teamControls = {
                  set: async enabled => {
                    const response = await agentTeams.setEnabled(sessionId, enabled);
                    return response && response.ok ? null : (response?.error?.message || 'agentTeams.setEnabled failed');
                  }
                };
              }
            } catch (e) { /* remote.agentTeams 未就绪：跳过默认开启兜底 */ }
            try {
              const directory = ctx.modelDirectories.directoryFor(sessionId);
              return {
                available, directory: directory.store, teamControls, isModelChild: false,
                load: () => { if (available) directory.load().catch(() => {}); },
                select: selection => available ? directory.select(selection) : Promise.resolve(undefined)
              };
            } catch {
              return {
                available: false, teamControls,
                directory: { subscribe: () => () => {}, getSnapshot: () => EMPTY_DIRECTORY_SNAPSHOT },
                load: () => {},
                select: () => Promise.resolve(undefined)
              };
            }
          }
        }, Selector));
      }
    };
  }
});
