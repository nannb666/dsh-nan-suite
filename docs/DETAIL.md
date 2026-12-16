# 楠 · DSH 增强套件

给 DeepSeek Harness Web GUI 的增强套件，侧边栏「楠」面板统一开关与调参，装完默认全开。

## 功能

1. **工具调用行配色**：写入 / 编辑行的动作名、图标、路径、文件大小、`+N`、`−N` 分层上色，亮暗各一套，内置 Codex / ZCode / 高对比三套预设。
2. **文件语言图标**：写入 / 编辑 / 读取行文件名前的 Material Icon，按扩展名匹配，素材内联不联网。
3. **Enter 换行**：Enter 换行、Ctrl/Cmd+Enter 发送，不影响命令菜单和输入法。
4. **提问卡片作答缓存**：刷新后恢复未提交的作答进度。
5. **切后台刷新**：手机切后台回来卡在「载入历史…」时自动刷新。
6. **URL.canParse 兼容**：Host 首页注入，补齐 iOS Safari 16.x 缺失的 API。
7. **子智能体模型（强制）**与**模型显示**。
8. **提示词注入**：原 dsh-prompt-inject 的功能，支持内联文本 / 文件模式 / `prompt_inject` 工具。

## 安装

```sh
dsh plugin --profile web add github:nannb666/dsh-nan-suite
```

重启 `dsh web`，刷新页面，侧边栏点「楠」。
