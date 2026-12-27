/**
 * @jipika/dsh-codex-effort-slider — host half.
 *
 * Owns the live (.volatile) reasoning-effort preferences edited on the plugin's
 * own settings page (client.js registers `settings.section`):
 *   - defaultEffort      默认推理强度（'model' = 跟随模型默认，其余为具体档位）
 *   - maxEffort          主会话最高推理强度上限（'ultra' = 不限制）
 *   - subagentMaxEffort  子代理最高推理强度上限（'ultra' = 不限制）
 *
 * Timing facts verified against DSH source (/tmp/dsh-src):
 *   - `agent/pre-step` is too late: agent-loop `preStep()` reads
 *     `this.model.current()` *before* dispatching `agent/pre-step`
 *     (core/agent-loop/src/agent.ts:291 vs 299).
 *   - `agent/request` is too late for reasoningEffort: agent-loop throws when
 *     a listener changes `proposedConfig.reasoningEffort` (agent.ts:620).
 *   - `llm/stream` is too late for prepared calls: `preparedCall.stream` throws
 *     `INVALID_PREPARED_CALL` when options differ from `resolvedConfig`
 *     (llm/llm/src/index.ts:998).
 *   - `session.append` cannot be reentered while another append is publishing
 *     (core/session-store/src/index.ts:469), so `session/event` cannot call
 *     `model.select()`.
 *
 * Therefore the two safe points are:
 *   1. `agent/created` — serial async lifecycle hook awaited before the driver
 *      releases queued input (core/agent/src/index.ts:606,
 *      core/agent-loop/src/index.ts:410-422). Async catalog lookup is safe here.
 *   2. `agent/inbox/claimed` — emitted synchronously by `inbox.claim()` *after*
 *      its internal `session.append` has finished, and immediately before
 *      `preStep()` reads `this.model.current()`
 *      (core/agent-loop/src/inbox.ts:201-206, agent.ts:290-291). Must stay
 *      synchronous and rely on the pre-warmed model-capability cache.
 *
 * @module @jipika/dsh-codex-effort-slider
 */

import z from '@deepseek-ai/schemastery'

/** Native reasoning efforts, weakest first. `ultra` sits last on purpose. */
export const EFFORT_ORDER = Object.freeze(['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max', 'ultra'])

export const EFFORT_CHOICES = Object.freeze([...EFFORT_ORDER])
export const DEFAULT_EFFORT_CHOICES = Object.freeze(['model', ...EFFORT_ORDER])
export const OVERRIDE_MAX_CHOICES = Object.freeze(['inherit', ...EFFORT_ORDER])
export const OVERRIDE_DEFAULT_CHOICES = Object.freeze(['inherit', 'model', ...EFFORT_ORDER])

export const ModelOverrideSchema = z.object({
  /** Per-model ceiling; 'inherit' falls back to the global maxEffort. */
  maxEffort: z
    .union(OVERRIDE_MAX_CHOICES)
    .default('inherit'),
  /** Per-model default effort; 'inherit' falls back to the global defaultEffort. */
  defaultEffort: z
    .union(OVERRIDE_DEFAULT_CHOICES)
    .default('inherit'),
})

export const Config = z.object({
  /** Default effort for new / untouched sessions. 'model' = follow model default. */
  defaultEffort: z
    .union(DEFAULT_EFFORT_CHOICES)
    .default('model')
    .volatile()
    .description('默认推理强度：新建或尚未手动选过档位的会话使用的起始档位；model = 跟随模型自身默认。'),
  /** Ceiling for root/main sessions. 'ultra' (default) means no ceiling at all. */
  maxEffort: z
    .union(EFFORT_CHOICES)
    .default('ultra')
    .volatile()
    .description('主会话最高推理强度上限：滑块不显示高于它的档位，超出的请求档位会被压到上限内。ultra = 不限制。'),
  /** Ceiling for child agents. 'ultra' (default) means no ceiling at all. */
  subagentMaxEffort: z
    .union(EFFORT_CHOICES)
    .default('ultra')
    .volatile()
    .description('子代理最高推理强度：子代理请求的档位高于它时会被压到它。选 ultra 等于不限制。'),
  /** Per-route overrides keyed by "provider/model"; inherit entries follow the globals above. */
  modelOverrides: z
    .dict(ModelOverrideSchema)
    .default({})
    .volatile()
    .description('按模型单独设置的推理强度覆盖（键为 provider/model；inherit = 继承上方全局设置）。'),
})

/** Key for per-route lookup: `${provider}/${model}`. */
export function routeKeyOf(provider, model) {
  return provider && model ? `${provider}/${model}` : ''
}

/**
 * Merge global defaults/ceilings with one model's override.
 * - Subagents keep using `subagentMaxEffort` (explicit child ceiling) and 'model' default.
 * - Main sessions inherit each field independently when the override is 'inherit'/absent.
 * Exported so tests and callers resolve the exact same precedence.
 */
export function resolveEffectiveEffortConfig(globalCfg, modelOverrides, provider, model, child = false) {
  const globalDefault = typeof globalCfg?.defaultEffort === 'string' ? globalCfg.defaultEffort : 'model'
  const globalMax = typeof globalCfg?.maxEffort === 'string' ? globalCfg.maxEffort : 'ultra'
  const subMax = typeof globalCfg?.subagentMaxEffort === 'string' ? globalCfg.subagentMaxEffort : 'ultra'
  if (child) return { defaultEffort: 'model', maxEffort: subMax }

  const override = modelOverrides && typeof modelOverrides === 'object'
    ? modelOverrides[routeKeyOf(provider, model)]
    : undefined
  const ovDefault = override && override.defaultEffort
  const ovMax = override && override.maxEffort
  const defaultEffort = ovDefault && ovDefault !== 'inherit' && OVERRIDE_DEFAULT_CHOICES.includes(ovDefault)
    ? ovDefault
    : globalDefault
  const maxEffort = ovMax && ovMax !== 'inherit' && OVERRIDE_MAX_CHOICES.includes(ovMax)
    ? ovMax
    : globalMax
  return { defaultEffort, maxEffort }
}

/** Volatile fields resolve to a live `Volatile` reference exposing `.get()`. */
export function readConfigValue(value) {
  return value !== null && typeof value === 'object' && typeof value.get === 'function'
    ? value.get()
    : value
}

const rankOf = effort => EFFORT_ORDER.indexOf(effort)

/**
 * Highest effort in `efforts` that does not exceed `ceiling`.
 * @param {readonly string[]} efforts - effort ids the model's catalog entry lists.
 * @param {string} ceiling - configured ceiling ('ultra' = unrestricted).
 * @returns {string|undefined} chosen effort id, or undefined when nothing fits.
 */
export function clampEffort(efforts, ceiling) {
  if (!Array.isArray(efforts) || efforts.length === 0) return undefined
  const limit = rankOf(ceiling)
  if (limit < 0) return undefined
  const fitting = efforts.filter(effort => rankOf(effort) >= 0 && rankOf(effort) <= limit)
  if (fitting.length === 0) return undefined
  return fitting.reduce((best, effort) => (rankOf(effort) > rankOf(best) ? effort : best))
}

/**
 * Resolve the concrete effort id to record for one agent turn.
 *
 * Guarantees:
 *   - Never returns an effort outside `info.efforts` when `info` is known, so our
 *     policy can never cause `UNSUPPORTED_REASONING_EFFORT`.
 *   - Never raises an effort above `ceiling`; if every advertised effort sits
 *     above the ceiling (impossible overlap), returns `undefined` (= no change,
 *     let the adapter default run) instead of breaking the request.
 *   - When applying `defaultEffort`: exact hit wins; otherwise step DOWN to the
 *     nearest allowed lower effort, or the lowest allowed effort when the model
 *     only offers higher tiers. Capped by `ceiling` first.
 *
 * @param {object} input
 * @param {string|undefined} input.currentEffort - session's current effort.
 * @param {string|undefined} input.modelDefaultEffort - model's catalog default effort.
 * @param {boolean} input.applyDefault - true when defaultEffort should be applied.
 * @param {string|undefined} input.defaultEffort - configured defaultEffort ('model' allowed).
 * @param {string|undefined} input.ceiling - configured ceiling ('ultra' = no ceiling).
 * @param {{efforts: string[], defaultEffort?: string}|undefined} [info] - cached model capability.
 * @returns {{effort: string|undefined, changed: boolean, remove: boolean}}
 *   `effort`: target id; `remove`: record selection without reasoningEffort.
 */
export function resolvePolicyEffort({ currentEffort, modelDefaultEffort, applyDefault, defaultEffort, ceiling, info }) {
  const limitId = typeof ceiling === 'string' && rankOf(ceiling) >= 0 ? ceiling : 'ultra'
  const limit = rankOf(limitId)
  const known = Boolean(info && Array.isArray(info.efforts) && info.efforts.length > 0)

  // Without catalog metadata we never invent an effort id (risk of
  // UNSUPPORTED_REASONING_EFFORT on models that lack medium/xhigh). `agent/created`
  // pre-warms the cache and is awaited before any turn runs, so first turns are known.
  if (!known) return { effort: currentEffort, changed: false, remove: false }

  const allowed = info.efforts.filter(id => rankOf(id) >= 0 && rankOf(id) <= limit)
  // Degenerate config: every effort the model offers sits above the ceiling.
  if (allowed.length === 0) return { effort: currentEffort, changed: false, remove: false }

  const maxAllowed = allowed.reduce((best, id) => (rankOf(id) > rankOf(best) ? id : best))
  const minAllowed = allowed.reduce((best, id) => (rankOf(id) < rankOf(best) ? id : best))
  const catDefault = info.defaultEffort ?? modelDefaultEffort
  const nearestLowerOrMin = (targetRank) => {
    const exact = allowed.find(id => rankOf(id) === targetRank)
    if (exact !== undefined) return exact
    const lower = allowed.filter(id => rankOf(id) < targetRank)
      .reduce((best, id) => (best === undefined || rankOf(id) > rankOf(best) ? id : best), undefined)
    return lower ?? minAllowed
  }

  // Path 1: fresh / untouched session -> apply configured default effort.
  if (applyDefault) {
    if (typeof defaultEffort === 'string' && defaultEffort !== 'model' && rankOf(defaultEffort) >= 0) {
      const next = nearestLowerOrMin(Math.min(rankOf(defaultEffort), limit))
      return next === currentEffort
        ? { effort: currentEffort, changed: false, remove: false }
        : { effort: next, changed: true, remove: false }
    }
    // defaultEffort === 'model': follow model default when it fits ceiling;
    // otherwise pin the highest allowed effort explicitly (omitting reasoningEffort
    // would make llm.resolveCallWithInfo fall back to the model's over-ceiling default).
    if (catDefault !== undefined && allowed.includes(catDefault)) {
      // When currentEffort is undefined, omission resolves to catDefault in llm.
      if (currentEffort === undefined || currentEffort === catDefault) {
        return { effort: currentEffort, changed: false, remove: false }
      }
      return { effort: catDefault, changed: true, remove: false }
    }
    if (currentEffort === maxAllowed) return { effort: currentEffort, changed: false, remove: false }
    return { effort: maxAllowed, changed: true, remove: false }
  }

  // Path 2: respect session's own choice; only enforce ceiling / validity.
  if (currentEffort === undefined) {
    // llm will use catDefault; only safe to omit when catDefault itself fits the ceiling.
    if (catDefault !== undefined && allowed.includes(catDefault)) {
      return { effort: undefined, changed: false, remove: false }
    }
    return { effort: maxAllowed, changed: true, remove: false }
  }
  if (allowed.includes(currentEffort)) {
    return { effort: currentEffort, changed: false, remove: false }
  }
  if (rankOf(currentEffort) >= 0 && rankOf(currentEffort) > limit) {
    const next = allowed.filter(id => rankOf(id) <= limit)
      .reduce((best, id) => (rankOf(id) > rankOf(best) ? id : best), minAllowed)
    return { effort: next, changed: true, remove: false }
  }
  // currentEffort is unknown to this model's catalog (e.g. inherited `ultra`):
  // prefer model default when allowed, otherwise highest allowed.
  const next = catDefault !== undefined && allowed.includes(catDefault) ? catDefault : maxAllowed
  return { effort: next, changed: next !== currentEffort, remove: false }
}

/** Normalize reasoning effort entries from either listModels or resolveModelInfo. */
function effortIdsFrom(value) {
  if (!Array.isArray(value)) return undefined
  const ids = value.map(item => (typeof item === 'string' ? item : item?.id)).filter(id => typeof id === 'string' && id.length > 0)
  return ids.length > 0 ? ids : undefined
}

/**
 * Extract { efforts, defaultEffort } from any model entry shape DSH versions emit.
 * Exported for unit tests.
 */
export function normalizeModelReasoning(entry) {
  if (!entry || typeof entry !== 'object') return undefined
  const reasoning = entry.reasoning && typeof entry.reasoning === 'object' ? entry.reasoning : undefined
  const efforts = effortIdsFrom(entry.reasoningEfforts) ?? effortIdsFrom(reasoning?.efforts)
  if (!efforts) return undefined
  const defaultEffort = reasoning?.defaultEffort
    ?? (typeof entry.defaultReasoningEffort === 'string' ? entry.defaultReasoningEffort : undefined)
  return { efforts, ...(defaultEffort === undefined ? {} : { defaultEffort }) }
}

/** Extract declared reasoning efforts for one model from listModels / resolveModelInfo. */
async function lookupModelReasoning(ctx, provider, model) {
  const llm = ctx.get('llm')
  if (!llm) return undefined
  if (typeof llm.resolveModelInfo === 'function') {
    try {
      const info = await llm.resolveModelInfo(provider, model)
      const found = normalizeModelReasoning(info)
      if (found) return found
    } catch { /* fall back to listModels */ }
  }
  if (typeof llm.listModels === 'function') {
    const models = await llm.listModels(provider)
    const entry = Array.isArray(models) ? models.find(item => item.id === model) : undefined
    return normalizeModelReasoning(entry)
  }
  return undefined
}

function hasRecordedHeader(agent) {
  try {
    return agent?.session?.requestHeader?.() !== undefined
  } catch {
    return false
  }
}

function isSubagent(agent) {
  return agent?.session?.header?.origin === 'subagent'
}

/**
 * @param ctx - host context.
 * @param config - resolved plugin Config (volatile refs on Config fields).
 */
export function apply(ctx, config) {
  /** Pre-warmed model capability cache: `${provider}/${model}` -> { efforts, defaultEffort? }. */
  const modelCache = new Map()
  /** Sessions where the user made an explicit non-plugin model/effort selection this process. */
  const userSelected = new Set()
  /** Sessions where an unresolved/over-ceiling warning was already logged. */
  const warned = new Set()
  let internalWrite = false

  const readCfg = key => readConfigValue(config?.[key])
  const readPolicyFor = (current, child) => {
    const globalCfg = {
      defaultEffort: readCfg('defaultEffort') ?? 'model',
      maxEffort: readCfg('maxEffort') ?? 'ultra',
      subagentMaxEffort: readCfg('subagentMaxEffort') ?? 'ultra',
    }
    const overrides = readCfg('modelOverrides') ?? {}
    return resolveEffectiveEffortConfig(globalCfg, overrides, current?.provider, current?.model, child)
  }

  /** Record a selection through agent.model.select without marking it user-touched. */
  function applySelection(agent, outcome) {
    if (!outcome || !outcome.changed || outcome.effort === undefined) return false
    const current = agent.model?.current?.()
    if (!current || !current.provider || !current.model) return false
    const next = { provider: current.provider, model: current.model, reasoningEffort: outcome.effort }
    // Do not loop-select an identical selection.
    if (next.reasoningEffort === current.reasoningEffort && (next.reasoningEffort !== undefined || current.reasoningEffort === undefined)) {
      return false
    }
    internalWrite = true
    try {
      agent.model.select(next)
      return true
    } finally {
      internalWrite = false
    }
  }

  async function ensureCached(provider, model, force = false) {
    const key = `${provider}/${model}`
    if (!force && modelCache.has(key)) return modelCache.get(key)
    try {
      const info = await lookupModelReasoning(ctx, provider, model)
      if (info) {
        modelCache.set(key, info)
        return info
      }
    } catch (error) {
      ctx.logger?.warn?.(`dsh-codex-reasoning-effort-slider: cannot read model info for ${key}: ${error instanceof Error ? error.message : String(error)}`)
    }
    return undefined
  }

  async function refreshCatalog() {
    const llm = ctx.get('llm')
    if (!llm || typeof llm.listProviders !== 'function') return
    let providers = []
    try { providers = llm.listProviders() || [] } catch { return }
    await Promise.all(providers.map(async provider => {
      const providerId = typeof provider === 'string' ? provider : provider?.id
      if (!providerId || typeof llm.listModels !== 'function') return
      try {
        const models = await llm.listModels(providerId)
        if (!Array.isArray(models)) return
        await Promise.all(models.map(async entry => {
          if (!entry?.id) return
          let found = normalizeModelReasoning(entry)
          if (!found && typeof llm.resolveModelInfo === 'function') {
            try { found = normalizeModelReasoning(await llm.resolveModelInfo(providerId, entry.id)) } catch { /* ignore */ }
          }
          if (found) modelCache.set(`${providerId}/${entry.id}`, found)
        }))
      } catch { /* provider may be offline / unconfigured */ }
    }))
  }

  /** Decide applyDefault: only for sessions with no prior request and no manual user choice. */
  function shouldApplyDefault(sessionId, agent) {
    if (userSelected.has(sessionId)) return false
    return !hasRecordedHeader(agent)
  }

  // Track explicit user selections (composer slider, /model, RPC selectModel).
  // Reentrant guard: session/event fires synchronously inside our own model.select,
  // so `internalWrite` cleanly separates plugin writes from user writes.
  ctx.effect(() => ctx.on('session/event', (session, event) => {
    if (event?.type !== 'model/selection' || internalWrite) return
    if (session?.id !== undefined) userSelected.add(session.id)
  }), 'dsh-codex-effort-slider: track user model selection')

  // Startup catalog warm-up + invalidation subscriptions.
  ctx.effect(() => {
    const timers = [setTimeout(() => { void refreshCatalog() }, 500)]
    if (typeof timers[0]?.unref === 'function') timers[0].unref()
    const offs = [
      ctx.on('llm/adapters-updated', () => { void refreshCatalog() }),
      ctx.on('llm/models-updated', () => { void refreshCatalog() }),
    ]
    return () => {
      timers.forEach(clearTimeout)
      offs.forEach(off => { if (typeof off === 'function') off() })
    }
  }, 'dsh-codex-effort-slider: model capability cache')

  // Hook 1: agent/created — async catalog lookup is safe (serial + awaited before loop).
  ctx.effect(() => ctx.on('agent/created', async ({ agent }) => {
    if (!agent?.model) return
    try {
      const current = agent.model.current?.()
      const sessionId = agent.session?.id ?? agent.id
      const child = isSubagent(agent)
      const { maxEffort: ceiling, defaultEffort } = readPolicyFor(current, child)
      const applyDefault = !child && shouldApplyDefault(sessionId, agent)
      if (ceiling === 'ultra' && !applyDefault) return

      let info
      if (current?.provider && current?.model) {
        info = modelCache.get(`${current.provider}/${current.model}`) ?? await ensureCached(current.provider, current.model)
      }
      // Re-read volatile config after the await in case it changed meanwhile (or user switched model).
      const now = agent.model.current?.()
      if (!now) return
      const { maxEffort: ceilingNow, defaultEffort: defaultNow } = readPolicyFor(now, child)
      const applyDefaultNow = !child && shouldApplyDefault(sessionId, agent)
      if (ceilingNow === 'ultra' && !applyDefaultNow) return
      const outcome = resolvePolicyEffort({
        currentEffort: now.reasoningEffort,
        modelDefaultEffort: info?.defaultEffort,
        applyDefault: applyDefaultNow,
        defaultEffort: defaultNow,
        ceiling: ceilingNow,
        info,
      })
      applySelection(agent, outcome)
    } catch (error) {
      ctx.logger?.warn?.(`dsh-codex-reasoning-effort-slider: effort policy at agent/created skipped: ${error instanceof Error ? error.message : String(error)}`)
    }
    return undefined
  }), 'dsh-codex-effort-slider: agent creation effort policy')

  // Hook 2: agent/inbox/claimed — synchronous gate right before `model.current()` freezes
  // the step selection. Runs for every turn/step batch claim, including mid-turn steers.
  ctx.effect(() => ctx.on('agent/inbox/claimed', ({ agent }) => {
    if (!agent?.model) return
    try {
      const current = agent.model.current?.()
      if (!current) return
      const sessionId = agent.session?.id ?? agent.id
      const child = isSubagent(agent)
      const { maxEffort: ceiling, defaultEffort } = readPolicyFor(current, child)
      const applyDefault = !child && shouldApplyDefault(sessionId, agent)
      // Fast no-op when nothing can change.
      if (!applyDefault && (ceiling === 'ultra' || (current.reasoningEffort !== undefined && rankOf(current.reasoningEffort) <= rankOf(ceiling)))) {
        return
      }
      const info = current.provider && current.model ? modelCache.get(`${current.provider}/${current.model}`) : undefined
      const outcome = resolvePolicyEffort({
        currentEffort: current.reasoningEffort,
        modelDefaultEffort: info?.defaultEffort,
        applyDefault,
        defaultEffort,
        ceiling,
        info,
      })
      const changed = applySelection(agent, outcome)
      if (changed && !info && outcome.effort !== undefined && sessionId !== undefined) {
        const warnKey = `${sessionId}:${outcome.effort}`
        if (!warned.has(warnKey)) {
          warned.add(warnKey)
          ctx.logger?.debug?.(`dsh-codex-effort-slider: applied effort "${outcome.effort}" before catalog cache warmed for session ${sessionId}`)
        }
      }
    } catch (error) {
      ctx.logger?.warn?.(`dsh-codex-effort-slider: inbox effort policy skipped: ${error instanceof Error ? error.message : String(error)}`)
    }
  }), 'dsh-codex-effort-slider: pre-freeze effort ceiling gate')

  // Declare that this plugin ships its own settings page (official convention:
  // packages/settings/settings/README.md — clients do not auto-render schemas).
  ctx.inject(['settings'], (child) => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber), 'dsh-codex-effort-slider: settings presentation')
  })
}
