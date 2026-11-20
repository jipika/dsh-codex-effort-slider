/**
 * dsh-codex-reasoning-effort-slider — host half.
 *
 * Only job here: keep child agents (subagents) from running hotter than the
 * effort ceiling the user picks in Settings. The composer slider itself is the
 * browser half; it never sees a child agent.
 *
 * Hook choice: `agent/created`, not `agent/request`. The waterfall in
 * agent-loop's `prepareRequest` freezes provider/model/reasoningEffort before it
 * dispatches `agent/request`, and throws if a listener proposes different ones
 * ("use agent.model.select() before step preparation"). So the ceiling has to be
 * applied while the child is being created: read its current selection, and when
 * the requested effort sits above the ceiling, rewrite it through
 * `agent.model.select()`, which appends a `model/selection` record the pre-step
 * listener then honours.
 *
 * The ceiling is a plugin Config field, so DSH's settings service renders it as a
 * form row automatically (SettingsForms reads live plugin schemas) — no custom
 * RPC channel, no hand-written settings page.
 *
 * @module @local/dsh-codex-reasoning-effort-slider
 */

import z from '@deepseek-ai/schemastery'

/** Native reasoning efforts, weakest first. `ultra` sits last on purpose. */
export const EFFORT_ORDER = Object.freeze(['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max', 'ultra'])

export const Config = z.object({
  /** Ceiling for child agents. 'ultra' (default) means no ceiling at all. */
  subagentMaxEffort: z
    .union(['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max', 'ultra'])
    .default('ultra')
    .description('子代理最高推理强度：子代理请求的档位高于它时会被压到它。选 ultra 等于不限制。'),
})

const rankOf = effort => EFFORT_ORDER.indexOf(effort)

/**
 * Highest effort a model actually advertises that does not exceed the ceiling.
 * @param efforts - effort ids the model's catalog entry lists.
 * @param ceiling - the configured ceiling.
 * @returns the chosen effort id, or undefined when nothing fits.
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
 * Apply the ceiling to one child agent.
 * @param ctx - host context (used for the model catalog).
 * @param agent - the child agent just created.
 * @param ceiling - configured ceiling.
 * @param logger - logger for the diagnostic path.
 */
async function clampChild(ctx, agent, ceiling, logger) {
  if (ceiling === 'ultra') return
  const current = agent.model?.current?.()
  if (current === undefined || current.reasoningEffort === undefined) return
  if (rankOf(current.reasoningEffort) <= rankOf(ceiling)) return

  let efforts
  try {
    const models = await ctx.get('llm').listModels(current.provider)
    const entry = models?.find(model => model.id === current.model)
    const declared = entry?.reasoningEfforts ?? entry?.reasoning?.efforts
    efforts = Array.isArray(declared)
      ? declared.map(effort => (typeof effort === 'string' ? effort : effort?.id)).filter(Boolean)
      : undefined
  } catch (error) {
    logger?.warn?.(`dsh-codex-reasoning-effort-slider: cannot read model catalog for ${current.provider}/${current.model}: ${error instanceof Error ? error.message : String(error)}`)
    return
  }

  const next = clampEffort(efforts, ceiling)
  if (next === undefined || next === current.reasoningEffort) return
  agent.model.select({ ...current, reasoningEffort: next })
}

/**
 * @param ctx - host context.
 * @param config - resolved plugin Config.
 */
export function apply(ctx, config) {
  const ceiling = config?.subagentMaxEffort ?? 'ultra'
  if (ceiling === 'ultra') return
  ctx.effect(() => ctx.on('agent/created', async ({ agent }) => {
    // Only children: the ceiling is explicitly about subagents, and the parent
    // session's effort is the user's own choice from the composer slider.
    if (agent?.session?.header?.origin !== 'subagent') return undefined
    try {
      await clampChild(ctx, agent, ceiling, ctx.logger)
    } catch (error) {
      ctx.logger?.warn?.(`dsh-codex-reasoning-effort-slider: subagent effort ceiling skipped: ${error instanceof Error ? error.message : String(error)}`)
    }
    return undefined
  }), 'dsh-codex-reasoning-effort-slider: subagent effort ceiling')
}
