# 楠 · DSH 增强套件（dsh-nan-suite）

> 给 DeepSeek Harness Web GUI 的六项增强，全部在侧边栏的「楠」面板里开关和调参，装完默认全开。

![楠面板](docs/panel.png)

## 功能

### 1. 工具调用行配色

按 Codex 的分层风格给**写入 / 编辑**行的动作名、图标、路径、文件大小、`+N`、`−N` 分别上色：

- 亮色 / 暗色主题各一套颜色；
- 动作名可调字重，`+N / −N` 可调字号与字重；
- 内置「Codex 分层」「ZCode 青绿」「高对比」三套预设，也可以逐项调；
- 默认只对写入和编辑生效，可在面板里勾选读取、搜索、命令、思考。

### 2. 文件语言图标

在**写入 / 编辑 / 读取**行的文件名前显示 ZCode 同款 Material Icon：

- 按扩展名匹配：`.go` → Go、`.py` → Python、`.ts` → TypeScript、`.md` → Markdown、`.sql` → 数据库、`.sh` → 终端……
- 图标大小、与文件名间距、垂直微调都可调；
- 素材内联在插件里，不联网；认不出的文件用通用文档图标兜底。

### 3. Enter 换行

DSH 原生是 Enter 发送、Shift+Enter 换行，设置里没有「Enter 换行」的开关。打开这一项后：

- **Enter 换行**；
- **Ctrl+Enter / Cmd+Enter 发送**（DSH 原生手势）；
- 右下角发送按钮照常可用；
- 输入 `/`、`@` 弹出命令 / 文件菜单时，Enter 仍然是选中菜单项；
- 输入法选词过程中的 Enter 不受影响。

### 4. 提问卡片作答缓存

提问卡片还没提交时刷新页面，已选的选项、填写的文字、当前第几题会按会话存在浏览器本地，刷新后自动按原顺序回填：

- 保留天数、每会话最多保留多少组都可调；
- 提交或放弃整组后自动清掉对应缓存。

> 这一项通过模拟卡片点击实现，依赖提问卡片的 DOM 结构；DSH 大版本升级后如果卡片改版，可能需要跟着调整。

### 5. 切后台刷新

手机切后台再切回时，如果页面卡在「载入历史…」：

- 后台停留超过阈值（默认 30 秒）→ 直接整页刷新；
- 短停留 → 再观察 5 秒，仍卡住才刷新；
- 阈值、判定时长、轮询间隔都可调。

### 6. URL.canParse 兼容

iOS Safari 16.x 没有 `URL.canParse` / `URL.parse`，DSH 渲染聊天正文时会直接抛错。插件由 Host 端在首页 `<head>` 注入补丁，赶在 Web 客户端启动之前执行，不覆盖浏览器自带的实现。

## 安装

### 从 GitHub 安装（推荐）

```sh
dsh plugin --profile web add github:nannb666/dsh-nan-suite
```

然后重启 `dsh web`（或按你部署方式重启 Host）。桌面版 DSH 需要在它自己的 profile 上单独安装一次。

### 本地目录安装（开发调试）

```sh
dsh plugin --profile web add /path/to/dsh-nan-suite
```

### 安装完成后

1. 重启 `dsh web`；
2. 刷新页面；
3. 侧边栏出现「楠」图标，点开就是设置面板；
4. 所有功能默认开启，改任何一项即时生效（URL 兼容补丁除外，改完要刷新一次）。

## 配置

所有配置保存在 DSH 的用户设置里（Host 端 `dsh-nan-suite` 命名空间），手机和电脑共用一套，不需要改配置文件。

面板里可调：

| 分组 | 配置项 |
| --- | --- |
| 工具行配色 | 总开关、生效工具、三套预设、亮/暗各 6 个颜色（动作名 / 图标 / 路径 / 文件大小 / +N / −N）、动作名字重、`+N/−N` 字号与字重、文件大小字号 |
| 文件语言图标 | 总开关、生效工具、图标大小、间距、垂直微调 |
| Enter 换行 | 总开关 |
| 提问卡片缓存 | 总开关、保留天数、每会话上限 |
| 切后台刷新 | 总开关、后台停留阈值、卡住判定时长、轮询间隔 |
| URL 兼容 | 总开关（改完刷新页面生效） |

面板底部有「恢复默认」，一键回到出厂值。

## 兼容性

- DSH `0.2.x`（Web 端；桌面版同一套 Web 客户端也能用）；
- 插件只改前端显示与交互，不改会话数据、不改模型请求；
- 提问缓存、语言图标、配色依赖 DSH 当前的前端 DOM 结构（`data-tool`、`data-disclosure-header`、`.fileLink` 等），DSH 大版本升级后如果结构变化，需要更新插件。

## 目录结构

```
dsh-nan-suite/
├── package.json          # 插件清单（Host 入口 + Web 客户端 + bundle patch）
├── cordis.patch.yml      # 安装时插入的 loader 行
├── index.js              # Host：配置 schema、URL.canParse 首页注入
├── client.js             # Web 客户端：侧边栏「楠」面板与六项功能
├── locale/               # 插件列表的标题与描述
├── icon.svg              # 插件图标
├── docs/DETAIL.md        # 插件详情
└── README.md
```

## 图标素材

文件语言图标来自 [Material Icon Theme](https://github.com/PKief/vscode-material-icon-theme)（MIT），已内联进 `client.js`，不发起网络请求。

## 许可

MIT
