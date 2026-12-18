/**
 * 楠 · DSH 增强套件 — Host 端
 *
 * 负责：
 * 1. 声明一份 volatile 配置 schema，让浏览器里的「楠」面板通过 DSH 的用户设置
 *    读写这些开关和颜色（跨设备同步，改完即时生效）。
 * 2. 在首页注入 URL.canParse / URL.parse 兼容补丁，赶在 Web 客户端启动之前执行。
 * 3. 提示词注入（原 dsh-prompt-inject）：注册全局 systemPrompt 段、文件模式
 *    与 prompt_inject 工具，配置同样走 dsh-nan-suite 的配置命名空间。
 */
import { copyFileSync, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, resolve } from 'node:path'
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

/** 提示词注入：全局系统提示词段名（沿用原 dsh-prompt-inject 的段名）。 */
const PROMPT_SECTION_NAME = 'prompt-inject:user'

/** 提示词注入默认顺序：排在 DSH 自带最后一段之后。 */
const DEFAULT_PROMPT_ORDER = 10300

/** 取 volatile 配置的真实值；普通值原样返回。 */
function promptValue(value) {
  if (value && typeof value === 'object' && typeof value.get === 'function') {
    try {
      return value.get()
    } catch {
      return undefined
    }
  }
  return value
}

/** 收敛成字符串。 */
function promptText(value, fallback = '') {
  const plain = promptValue(value)
  if (typeof plain === 'string') return plain
  if (plain === undefined || plain === null) return fallback
  return String(plain)
}

/** 收敛成布尔。 */
function promptBool(value, fallback) {
  const plain = promptValue(value)
  return typeof plain === 'boolean' ? plain : fallback
}

/** 收敛成有限数字。 */
function promptNumber(value, fallback) {
  const plain = Number(promptValue(value))
  return Number.isFinite(plain) ? plain : fallback
}

/** 解析 ~、$DSH_HOME、$VAR、${VAR}、%VAR%；相对路径按 DSH home 解析。 */
function expandPromptPath(raw) {
  let text = typeof raw === 'string' ? raw.trim() : ''
  if (!text) return ''
  const home = homedir()
  const dshHome = process.env.DSH_HOME || join(home, '.dsh')
  text = text.replace(/^~(?=$|[\\/])/, () => home)
  text = text.replace(/^\$DSH_HOME(?=$|[\\/])/, () => dshHome)
  text = text.replace(/\$\{DSH_HOME\}/g, () => dshHome)
  text = text.replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)\}/g, (match, key) => process.env[key] ?? match)
  text = text.replace(/%([A-Za-z_][A-Za-z0-9_]*)%/g, (match, key) => process.env[key] ?? match)
  return isAbsolute(text) ? text : resolve(dshHome, text)
}

/** (mtime, size) 命中就复用上次读到的文本，避免每个回合都重新读盘。 */
const promptFileCache = new Map()

function readPromptFileCached(path) {
  const stats = statSync(path)
  const cached = promptFileCache.get(path)
  if (cached && cached.mtimeMs === stats.mtimeMs && cached.size === stats.size) return cached.text
  const text = readFileSync(path, 'utf8')
  promptFileCache.set(path, { mtimeMs: stats.mtimeMs, size: stats.size, text })
  return text
}

/** 计算当前提示词注入状态：contentFile 非空且可读时优先于内联 content。 */
function resolvePromptState(options, logger) {
  const enabled = promptBool(options.enabled, true)
  const file = expandPromptPath(promptText(options.contentFile, ''))
  let text = ''
  let source = 'none'
  if (file) {
    try {
      text = readPromptFileCached(file)
      source = 'file'
    } catch (error) {
      if (error && error.code !== 'ENOENT') {
        logger?.warn?.('[dsh-nan-suite] 读取提示词文件失败: ' + file + ' —— ' + String(error?.message ?? error))
      }
    }
  }
  if (!text) {
    const inline = promptText(options.content, '')
    if (inline) {
      text = inline
      source = 'inline'
    }
  }
  if (promptBool(options.trim, true)) text = text.trim()
  return { enabled, text, source, file }
}

/** 把 dsh-nan-suite 的配置字段收敛成提示词状态。 */
function promptConfigToState(config) {
  return {
    enabled: promptBool(config.promptEnabled, true),
    content: promptText(config.promptContent, ''),
    contentFile: promptText(config.promptContentFile, ''),
    order: promptNumber(config.promptOrder, DEFAULT_PROMPT_ORDER),
    complete: promptBool(config.promptComplete, false),
    interpolate: promptBool(config.promptInterpolate, false),
    trim: promptBool(config.promptTrim, true),
    tool: promptBool(config.promptTool, true)
  }
}

/** 把提示词状态映射回 dsh-nan-suite 的配置字段。 */
function promptStateToConfig(state) {
  return {
    promptEnabled: state.enabled,
    promptContent: state.content,
    promptContentFile: state.contentFile,
    promptOrder: state.order,
    promptComplete: state.complete,
    promptInterpolate: state.interpolate,
    promptTrim: state.trim,
    promptTool: state.tool
  }
}

/** defineTool 可选：解析不到 @deepseek-ai/dsh-tools 时用手写定义兜底。 */
async function loadPromptDefineTool() {
  try {
    const mod = await import('@deepseek-ai/dsh-tools')
    return mod?.defineTool ?? mod?.default?.defineTool
  } catch {
    return undefined
  }
}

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

  // ---- 界面增强开关 ----
  modelChipEnabled: z.boolean().default(true).volatile(),
  modelMenuPlacementEnabled: z.boolean().default(true).volatile(),
  quoteBelowEnabled: z.boolean().default(true).volatile(),
  draftAttachmentsEnabled: z.boolean().default(true).volatile(),
  subagentBadgeEnabled: z.boolean().default(true).volatile(),

  // ---- 提示词注入（原 dsh-prompt-inject 整合） ----
  promptEnabled: z.boolean().default(true).volatile(),
  promptContent: z.string().default('').volatile(),
  promptContentFile: z.string().default('').volatile(),
  promptOrder: z.number().default(10300).volatile(),
  promptComplete: z.boolean().default(false).volatile(),
  promptInterpolate: z.boolean().default(false).volatile(),
  promptTrim: z.boolean().default(true).volatile(),
  promptTool: z.boolean().default(true).volatile(),

  // ---- 子智能体强制模型（默认关） ----
  subagentModelEnabled: z.boolean().default(false).volatile(),
  subagentProvider: z.string().default('').volatile(),
  subagentModel: z.string().default('').volatile(),
  subagentEffort: z.string().default('').volatile(),
  subagentRunningSwitchEnabled: z.boolean().default(true).volatile(),
  subagentBadgeLight: z.string().default('#16A34A').volatile(),
  subagentBadgeDark: z.string().default('#22C55E').volatile(),

  // ---- 模型压缩阈值（compaction-basic 的 modelPolicies） ----
  // JSON：[{ provider, model, thresholdRatio?, headroomTokens?, maxTokens? }]
  compactionPolicies: z.string().default('').volatile()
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

  // ---- 提示词注入（原 dsh-prompt-inject 整合） ----
  let promptOverride
  const readPromptState = () => promptConfigToState(config)
  const readEffectivePromptState = () => {
    const state = readPromptState()
    if (promptOverride === undefined) return state
    return { ...state, ...promptOverride }
  }
  const promptStartupState = readPromptState()
  ctx.inject(['systemPrompt'], (child) => {
    child.effect(() => child.systemPrompt.section({
      name: PROMPT_SECTION_NAME,
      order: promptStartupState.order,
      complete: promptStartupState.complete,
      interpolate: promptStartupState.interpolate,
      text: () => {
        const state = resolvePromptState(readEffectivePromptState(), ctx.logger)
        return state.enabled ? state.text : ''
      }
    }), 'nan-suite: 全局系统提示词段')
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
      // 模型压缩阈值：JSON 字符串，写入 preset-standard 的 compaction-basic.modelPolicies。
      let compactionManaged = false
      let compactionPolicies = []
      try {
        const rawCompaction = config.compactionPolicies.get()
        if (typeof rawCompaction === 'string' && rawCompaction.trim() !== '') {
          const parsed = JSON.parse(rawCompaction)
          if (Array.isArray(parsed)) {
            compactionManaged = true
            compactionPolicies = parsed
              .filter((item) => item && typeof item.provider === 'string' && item.provider !== '' && typeof item.model === 'string' && item.model !== '')
              .map((item) => ({
                provider: item.provider,
                model: item.model,
                ...(typeof item.thresholdRatio === 'number' ? { thresholdRatio: item.thresholdRatio } : {}),
                ...(typeof item.headroomTokens === 'number' ? { headroomTokens: item.headroomTokens } : {}),
                ...(typeof item.maxTokens === 'number' ? { maxTokens: item.maxTokens } : {})
              }))
          }
        }
      } catch (error) {
        child.logger.warn('nan-suite: invalid compactionPolicies JSON: %s', error && error.message ? error.message : error)
      }
      applying = true
      try {
        const row = child.configEditor.configuration().find((item) => item.entry && item.entry.options && item.entry.options.id === 'preset-standard')
        if (!row) return
        const current = row.entry.options.config || {}
        if (!Array.isArray(current.plugins)) return
        let changed = false
        const plugins = current.plugins.map((plugin) => {
          if (compactionManaged && plugin && plugin.id === 'compaction' && Array.isArray(plugin.config)) {
            const configs = plugin.config.map((tool) => {
              if (!tool || tool.id !== 'compaction-basic') return tool
              const configValue = tool.config || {}
              const existing = Array.isArray(configValue.modelPolicies) ? configValue.modelPolicies : []
              if (JSON.stringify(existing) === JSON.stringify(compactionPolicies)) return tool
              const next = { ...configValue }
              if (compactionPolicies.length > 0) next.modelPolicies = compactionPolicies
              else delete next.modelPolicies
              changed = true
              return { ...tool, config: next }
            })
            return { ...plugin, config: configs }
          }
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
        child.logger.info('nan-suite: updated preset-standard settings')
      } catch (error) {
        if (String((error && error.message) || '').includes('HMR transactions cannot be nested')) {
          // 在 HMR 重载上下文里注册的定时器会继承事务上下文，直接重试仍会嵌套失败。
          const hmr = ctx.get('hmr')
          const retry = () => { setTimeout(() => { void applyPresetDefaults() }, 800) }
          if (hmr && hmr.executing && typeof hmr.executing.exit === 'function') hmr.executing.exit(retry)
          else retry()
        }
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

  // 原 dsh-prompt-inject 的 prompt_inject 工具：让模型自己读写提示词配置。
  if (promptStartupState.tool) {
    void (async () => {
      const defineTool = await loadPromptDefineTool()
      const savePrompt = async (next) => {
        promptOverride = { ...(promptOverride ?? readPromptState()), ...next }
        const entry = ctx.fiber?.entry
        let editor
        try {
          editor = typeof ctx.get === 'function' ? ctx.get('configEditor') : undefined
        } catch {
          editor = undefined
        }
        if (!editor || !entry) {
          ctx.logger?.warn?.('nan-suite: 没有 configEditor，提示词改动只在本次运行内生效')
          return false
        }
        try {
          const nextState = { ...readPromptState(), ...promptOverride }
          await editor.edit(entry, (current) => ({ ...current, ...promptStateToConfig(nextState) }))
          return true
        } catch (error) {
          ctx.logger?.warn?.('nan-suite: 写入提示词配置失败: ' + String(error?.message ?? error))
          return false
        }
      }

      const describePrompt = (state) => {
        const lines = [
          '状态: ' + (state.enabled ? '启用' : '停用'),
          '来源: ' + (state.source === 'file'
            ? '文件 ' + state.file
            : state.source === 'inline'
              ? '内联 content'
              : '（无正文）'),
          '字符数: ' + state.text.length,
          '位置: order ' + promptStartupState.order + (promptStartupState.complete ? '（complete：取代整份系统提示词）' : '（越大越靠后，10300 = 最下面）')
        ]
        if (state.file && state.source !== 'file') lines.push('提示: 文件 ' + state.file + ' 不存在或为空，当前使用内联 content')
        if (state.text) lines.push('', state.text.length > 4000 ? state.text.slice(0, 4000) + '\n…（已截断）' : state.text)
        return lines.join('\n')
      }

      const runPromptAction = async (args) => {
        const action = String(args?.action ?? 'read').trim().toLowerCase()

        if (action === 'read' || action === 'status' || action === '') {
          return describePrompt(resolvePromptState(readEffectivePromptState(), ctx.logger))
        }

        if (action === 'enable' || action === 'disable') {
          const enabled = action === 'enable'
          const persisted = await savePrompt({ enabled })
          return (enabled ? '已启用' : '已停用')
            + (persisted ? '，并已写入 profile 配置（下个回合起生效）。' : '，本次运行内生效（配置未持久化）。')
        }

        if (action === 'set' || action === 'replace') {
          const text = String(args?.content ?? '')
          if (!text.trim()) return '没有收到 content，什么都没改。'
          const persisted = await savePrompt({ content: text, contentFile: '' })
          return '已改为内联注入，' + text.length + ' 字符'
            + (persisted ? '，并已写入 profile 配置。' : '，本次运行内生效（配置未持久化）。')
        }

        if (action === 'append') {
          const extra = String(args?.content ?? '')
          if (!extra.trim()) return '没有收到 content，什么都没改。'
          const current = resolvePromptState(readEffectivePromptState(), ctx.logger)
          const merged = current.text ? current.text + '\n\n' + extra : extra
          const persisted = await savePrompt({ content: merged, contentFile: '' })
          return '已追加到当前正文末尾，现共 ' + merged.length + ' 字符'
            + (persisted ? '，并已写入 profile 配置。' : '，本次运行内生效（配置未持久化）。')
        }

        if (action === 'file') {
          const path = String(args?.path ?? args?.content ?? '').trim()
          if (!path) return '没有收到 path，什么都没改。'
          const persisted = await savePrompt({ contentFile: path, content: '' })
          const state = resolvePromptState(readEffectivePromptState(), ctx.logger)
          return '已改为文件来源: ' + expandPromptPath(path)
            + (persisted ? '（已写入 profile 配置）' : '（本次运行内生效）')
            + '\n' + describePrompt(state)
        }

        if (action === 'clear') {
          const persisted = await savePrompt({ content: '', contentFile: '' })
          return '已清空注入内容'
            + (persisted ? '，并已写入 profile 配置。' : '，本次运行内生效（配置未持久化）。')
        }

        return '未知 action: ' + action + '（可用: read / set / append / file / clear / enable / disable）'
      }

      const toolOptions = {
        name: 'prompt_inject',
        description:
          'Read or change the system-prompt injection owned by the dsh-nan-suite plugin. '
          + 'action=read shows the effective text, its source, and whether injection is on; '
          + 'action=set replaces it with `content` (switching to inline text); '
          + 'action=append adds `content` to the end of the current effective text; '
          + 'action=file points the injection at a file path (`path`), read live on every turn; '
          + 'action=clear empties it; action=enable and action=disable toggle it. '
          + 'Changes take effect from the next turn and are persisted to the profile configuration when a config editor is present.',
        parameters: {
          action: {
            type: 'string',
            required: true,
            description: 'One of: read, set, append, file, clear, enable, disable.',
          },
          content: {
            type: 'string',
            description: 'Text for set/append (or a path alias for file).',
          },
          path: {
            type: 'string',
            description: 'File path for action=file. Supports ~ and environment variables.',
          },
        },
        output: {
          schema: { type: 'string' },
          render: (_args, value) => [{ type: 'text', text: String(value) }],
        },
        async execute(args) {
          return runPromptAction(args)
        },
      }

      const buildDefinition = () => (typeof defineTool === 'function'
        ? defineTool(toolOptions)
        : {
          name: toolOptions.name,
          description: toolOptions.description,
          parameters: {
            type: 'object',
            properties: {
              action: { type: 'string', description: toolOptions.parameters.action.description },
              content: { type: 'string', description: toolOptions.parameters.content.description },
              path: { type: 'string', description: toolOptions.parameters.path.description },
            },
            required: ['action'],
          },
          output: toolOptions.output,
          execute: toolOptions.execute,
        })

      try {
        ctx.inject(['tools'], (tctx) => {
          try {
            tctx.tools.register(buildDefinition())
            ctx.logger?.info?.('nan-suite: prompt_inject 工具已注册')
          } catch (error) {
            ctx.logger?.warn?.('nan-suite: prompt_inject 工具注册失败: ' + String(error?.message ?? error))
          }
        })
      } catch (error) {
        ctx.logger?.warn?.('nan-suite: 无法挂载 prompt_inject 工具: ' + String(error?.message ?? error))
      }
    })()
  }
}
