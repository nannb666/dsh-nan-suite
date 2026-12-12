/**
 * 楠 · DSH 增强套件 — Host 端
 *
 * 这里只做两件事：
 * 1. 声明一份 volatile 配置 schema，让浏览器里的「楠」面板通过 DSH 的用户设置
 *    读写这些开关和颜色（跨设备同步，改完即时生效）。
 * 2. 在首页注入 URL.canParse / URL.parse 兼容补丁，赶在 Web 客户端启动之前执行，
 *    这样 iOS Safari 16.x 上打开 DSH 不会因为缺少这两个 API 而崩掉聊天渲染。
 */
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

  // 强制新建的子智能体使用配置的模型与思考等级：
  // 子智能体创建后、首个请求前调用 agent.model.select，覆盖继承的父模型。
  // global: true 才能收到所有 Agent 的创建事件（agent/created 是 scoped 事件）。
  ctx.on('agent/created', ({ agent }) => {
    if (!agent || !agent.session) return
    const isSubagent = agent.session.origin === 'subagent' || agent.session.parentSession !== undefined
    if (!isSubagent) return
    const enabled = config.subagentModelEnabled.get()
    ctx.logger.info('nan-suite: subagent created, force model enabled=%s', enabled)
    if (!enabled) return
    const provider = config.subagentProvider.get()
    const model = config.subagentModel.get()
    if (!provider || !model) return
    const effort = config.subagentEffort.get()
    try {
      agent.model.select({
        provider,
        model,
        ...(effort ? { reasoningEffort: effort } : {})
      })
      ctx.logger.info('nan-suite: forced subagent %s -> %s/%s effort=%s', agent.id, provider, model, effort || 'default')
    } catch (error) {
      ctx.logger.warn('nan-suite: failed to force subagent model: %s', error && error.message ? error.message : error)
    }
  }, { global: true })
}
