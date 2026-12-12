/**
 * 楠 · DSH 增强套件 — Host 端
 *
 * 这里只做两件事：
 * 1. 声明一份 volatile 配置 schema，让浏览器里的「楠」面板通过 DSH 的用户设置
 *    读写这些开关和颜色（跨设备同步，改完即时生效）。
 * 2. 在首页注入 URL.canParse / URL.parse 兼容补丁，赶在 Web 客户端启动之前执行，
 *    这样 iOS Safari 16.x 上打开 DSH 不会因为缺少这两个 API 而崩掉聊天渲染。
 */
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import z from '@deepseek-ai/schemastery'

/** URL.canParse / URL.parse 兼容补丁：只在缺失时补，不覆盖浏览器自带的实现。 */
const URL_POLYFILL = `(() => {
  if (typeof URL.canParse !== 'function') {
    URL.canParse = function canParse(input, base) {
      try {
        new URL(input, base)
        return true
      } catch (error) {
        return false
      }
    }
  }
  if (typeof URL.parse !== 'function') {
    URL.parse = function parse(input, base) {
      try {
        return new URL(input, base)
      } catch (error) {
        return null
      }
    }
  }
})()`

const PROFILE_PATCH_MARKER = '# nan-suite: subagent-model-force (auto-generated; delete this block to revert)'

/**
 * 把子智能体强制模型写进 profile 的 cordis.patch.yml。
 * 只管理带标记的块，其他内容原样保留；写前备份，写后不做热重载（需重启 dsh）。
 * @param enabled - 是否启用强制模型。
 * @param provider - 子智能体使用的 provider。
 * @param model - 子智能体使用的模型。
 * @param effort - 思考等级；空字符串表示模型默认。
 */
function writeSubagentModelPatch(enabled, provider, model, effort) {
  const profilePatch = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'cordis.patch.yml')
  if (!existsSync(profilePatch)) return
  const original = readFileSync(profilePatch, 'utf8')
  const markerIndex = original.indexOf(PROFILE_PATCH_MARKER)
  const base = markerIndex === -1 ? original : original.slice(0, markerIndex).replace(/\s+$/, '') + '\n'
  let next = base
  if (enabled && provider && model) {
    const agentOptions = [
      '      provider: ' + JSON.stringify(provider),
      '      model: ' + JSON.stringify(model),
      ...(effort ? ['      reasoningEffort: ' + JSON.stringify(effort)] : [])
    ].join('\n')
    next = base + '\n' + PROFILE_PATCH_MARKER + '\n' + [
      '- id: tool-subagent',
      '  name: "@deepseek-ai/dsh-tool-subagent"',
      '  disabled: false',
      '  config:',
      '    provider: spawn',
      '    toolName: subagent',
      '    agentOptions:',
      agentOptions,
      '- id: tool-subagent-fork',
      '  name: "@deepseek-ai/dsh-tool-subagent"',
      '  disabled: false',
      '  config:',
      '    provider: fork',
      '    toolName: subagent_fork',
      '    agentOptions:',
      agentOptions
    ].join('\n') + '\n'
  }
  if (next === original) return
  copyFileSync(profilePatch, profilePatch + '.nan-backup')
  writeFileSync(profilePatch, next, 'utf8')
}

/**
 * 所有字段都是 volatile：DSH 的 settings 只把 volatile 字段投影成可编辑表单，
 * 非 volatile 字段只作为部署默认值存在，浏览器面板改不了。
 */
export const Config = z.object({
  // ---- 工具调用行配色 ----
  colorsEnabled: z.boolean().default(true).volatile(),
  colorTools: z.array(z.string()).default(['write', 'edit']).volatile(),
  statSize: z.string().default('13px').volatile(),
  statWeight: z.number().default(500).volatile(),
  metaSize: z.string().default('').volatile(),
  lightTitle: z.string().default('#0F1115').volatile(),
  lightTitleWeight: z.number().default(600).volatile(),
  lightIcon: z.string().default('#0F1115').volatile(),
  lightPath: z.string().default('#0F1115').volatile(),
  lightMeta: z.string().default('#81858C').volatile(),
  lightAdded: z.string().default('#16A34A').volatile(),
  lightRemoved: z.string().default('#DC2626').volatile(),
  darkTitle: z.string().default('#F9FAFB').volatile(),
  darkTitleWeight: z.number().default(600).volatile(),
  darkIcon: z.string().default('#F9FAFB').volatile(),
  darkPath: z.string().default('#F9FAFB').volatile(),
  darkMeta: z.string().default('#ADB2B8').volatile(),
  darkAdded: z.string().default('#22C55E').volatile(),
  darkRemoved: z.string().default('#EF4444').volatile(),

  // ---- 文件语言图标 ----
  langEnabled: z.boolean().default(true).volatile(),
  langTools: z.array(z.string()).default(['write', 'edit', 'read']).volatile(),
  langSize: z.number().default(18).volatile(),
  langGap: z.number().default(8).volatile(),
  langAlign: z.string().default('-4px').volatile(),

  // ---- 回车换行 ----
  enterNewline: z.boolean().default(true).volatile(),

  // ---- 提问卡片作答缓存 ----
  qcacheEnabled: z.boolean().default(true).volatile(),
  qcacheExpireDays: z.number().default(7).volatile(),
  qcacheMaxPerSession: z.number().default(20).volatile(),

  // ---- 切后台再回前台刷新 ----
  refreshEnabled: z.boolean().default(true).volatile(),
  hiddenThresholdSec: z.number().default(30).volatile(),
  stuckCheckSec: z.number().default(5).volatile(),
  stuckTickMs: z.number().default(500).volatile(),

  // ---- 默认模型与思考等级 ----
  applyModelDefaults: z.boolean().default(true).volatile(),
  // JSON：{"provider::model": "effortId"}，由「楠」面板写入
  modelDefaults: z.string().default('').volatile(),

  // ---- URL.canParse 兼容补丁 ----
  polyfillEnabled: z.boolean().default(true).volatile(),

  // ---- 子智能体强制模型（默认关） ----
  subagentModelEnabled: z.boolean().default(false).volatile(),
  subagentProvider: z.string().default('').volatile(),
  subagentModel: z.string().default('').volatile(),
  subagentEffort: z.string().default('').volatile(),
  subagentRunningSwitchEnabled: z.boolean().default(true).volatile(),
  subagentBadgeLight: z.string().default('#16A34A').volatile(),
  subagentBadgeDark: z.string().default('#22C55E').volatile()
})

/**
 * Host 插件入口。
 * @param ctx Host 插件上下文。
 * @param config 已校验的实时配置。
 */
export function apply(ctx, config) {
  // 关掉自动生成的配置页：这份配置由「楠」面板自己渲染，不需要设置里再出现一份。
  ctx.inject(['settings'], (child) => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber))
  })

  // 首页注入：放在 head，先于 shell bundle 与模块脚本执行，补齐 iOS Safari 16.x 缺的 API。
  ctx.on('webserver/index-inject', (table) => {
    if (!config.polyfillEnabled.get()) return
    table.push({ kind: 'script', placement: 'head', text: URL_POLYFILL })
  })

  // 旧的 profile 工具行覆盖块已弃用，启动时清理掉（改用 agent preset 覆盖）。
  try {
    writeSubagentModelPatch(false, '', '', '')
  } catch (error) {
    ctx.logger.warn('nan-suite: clean legacy patch block failed: %s', error && error.message ? error.message : error)
  }

  // 子智能体强制模型：改 agent preset（preset-standard）里 delegation 组内
  // tool-subagent / tool-subagent-fork 的 agentOptions，写入 profile 配置。
  // 这是 DSH 实际加载工具实例的位置；顶层工具行覆盖不会生效。
  ctx.inject(['configEditor'], (child) => {
    let applying = false
    const applyPresetDefaults = async () => {
      if (applying) return
      const enabled = config.subagentModelEnabled.get()
      const provider = config.subagentProvider.get()
      const model = config.subagentModel.get()
      const effort = config.subagentEffort.get()
      applying = true
      try {
        const row = child.configEditor.configuration().find((item) => item.entry && item.entry.options && item.entry.options.id === 'preset-standard')
        if (!row) return
        const current = row.entry.options.config || {}
        if (!Array.isArray(current.plugins)) return
        let changed = false
        const plugins = current.plugins.map((plugin) => {
          if (!plugin || plugin.id !== 'delegation' || !Array.isArray(plugin.config)) return plugin
          const configs = plugin.config.map((tool) => {
            if (!tool || (tool.id !== 'tool-subagent' && tool.id !== 'tool-subagent-fork')) return tool
            const configValue = tool.config || {}
            const has = configValue.agentOptions && configValue.agentOptions.provider
            let agentOptions
            if (enabled && provider && model) {
              const existing = configValue.agentOptions || {}
              const same = existing.provider === provider
                && existing.model === model
                && (existing.reasoningEffort || '') === effort
              if (same) return tool
              agentOptions = { provider, model, ...(effort ? { reasoningEffort: effort } : {}) }
            } else if (!has) {
              return tool
            } else {
              agentOptions = undefined
            }
            const next = { ...configValue }
            if (agentOptions) next.agentOptions = agentOptions
            else delete next.agentOptions
            changed = true
            return { ...tool, config: next }
          })
          return { ...plugin, config: configs }
        })
        if (!changed) return
        await child.configEditor.edit(row.entry, (configValue) => ({ ...configValue, plugins }))
        child.logger.info('nan-suite: updated preset-standard subagent agentOptions')
      } catch (error) {
        child.logger.warn('nan-suite: update preset-standard failed: %s', error && error.message ? error.message : error)
      } finally {
        applying = false
      }
    }
    let timer
    const schedule = () => {
      clearTimeout(timer)
      timer = setTimeout(() => { void applyPresetDefaults() }, 300)
    }
    schedule()
    child.on('settings/document-updated', schedule)
  })

  // 已创建/运行中的子智能体：每 2 秒检查一次，把模型选择切到配置值（下一步生效）。
  ctx.inject(['agents'], (child) => {
    const applyToRunning = () => {
      if (!config.subagentModelEnabled.get()) return
      if (!config.subagentRunningSwitchEnabled.get()) return
      const provider = config.subagentProvider.get()
      const model = config.subagentModel.get()
      if (!provider || !model) return
      const effort = config.subagentEffort.get()
      for (const agent of child.agents.list()) {
        try {
          const header = agent.session && agent.session.header
          if (!header || (header.origin !== 'subagent' && header.parentSession === undefined)) continue
          agent.model.select({ provider, model, ...(effort ? { reasoningEffort: effort } : {}) })
        } catch (error) {
          // 已释放的 Agent 取不到 model，忽略
        }
      }
    }
    const timer = setInterval(applyToRunning, 2000)
    child.effect(() => () => clearInterval(timer))
    applyToRunning()
  })
}
