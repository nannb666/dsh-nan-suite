/**
 * 楠 · DSH 增强套件 — Web 客户端
 *
 * 侧边栏「楠」面板：全部功能的开关与可调参数都在这里改，
 * 配置通过 DSH 的用户设置保存（跨设备同步，改完即时生效）。
 *
 * 功能：
 * 1. 工具调用行配色（Codex 分层风格，亮/暗各一套）
 * 2. 文件语言图标（ZCode 同款 Material Icon，按扩展名）
 * 3. Enter 换行、Ctrl/Cmd+Enter 发送
 * 4. 提问卡片作答缓存与刷新后恢复
 * 5. 切后台再回前台整页刷新
 * 6. URL.canParse / URL.parse 兼容（由 Host 端首页注入）
 * 7. 子智能体模型（强制）
 * 8. 子智能体模型显示
 * 9. 提示词注入（原 dsh-prompt-inject）
 */
window.__ModuleLoader__.load({
  id: 'dsh-nan-suite',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'dsh-nan-suite'
    const PANEL_ID = 'nan-suite'

    /* ============================================================
     * 一、常量：面板上的工具列表、默认配色、预设
     * ============================================================ */

    const TOOL_OPTIONS = [
      { id: 'write', label: '写入' },
      { id: 'edit', label: '编辑' },
      { id: 'read', label: '读取' },
      { id: 'search', label: '搜索' },
      { id: 'bash', label: '命令' },
      { id: 'think', label: '思考' }
    ]

    const PALETTE_PRESETS = [
      {
        id: 'codex',
        label: 'Codex 分层',
        light: { title: '#0F1115', icon: '#0F1115', path: '#0F1115', meta: '#81858C', added: '#16A34A', removed: '#DC2626' },
        dark: { title: '#F9FAFB', icon: '#F9FAFB', path: '#F9FAFB', meta: '#ADB2B8', added: '#22C55E', removed: '#EF4444' }
      },
      {
        id: 'zcode',
        label: 'ZCode 青绿',
        light: { title: '#18181B', icon: '#18181B', path: '#27272A', meta: '#71717A', added: '#16A34A', removed: '#DC2626' },
        dark: { title: '#FAFAFA', icon: '#FAFAFA', path: '#E4E4E7', meta: '#A1A1AA', added: '#22C55E', removed: '#EF4444' }
      },
      {
        id: 'contrast',
        label: '高对比',
        light: { title: '#000000', icon: '#000000', path: '#000000', meta: '#52525B', added: '#15803D', removed: '#B91C1C' },
        dark: { title: '#FFFFFF', icon: '#FFFFFF', path: '#FFFFFF', meta: '#A1A1AA', added: '#4ADE80', removed: '#F87171' }
      }
    ]

    /** 语言图标素材：Material Icon Theme（MIT），内联成 SVG 字符串，运行时转 data URI。 */
    const LANG_ICON_SVGS = {
      document:
        '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/><path fill="#42a5f5" d="M8 16h8v2H8zm0-4h8v2H8zm6-10H6c-1.1 0-2 .9-2 2v16c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8zm4 18H6V4h7v5h5z"/></svg>',
      go:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#00acc1" d="M2 12h4v2H2zm-2 4h6v2H0zm4 4h2v2H4zm16.954-5H14v3h3.239a4.42 4.42 0 0 1-3.531 2 2.65 2.65 0 0 1-2.053-.858 2.86 2.86 0 0 1-.628-2.28A4.515 4.515 0 0 1 15.292 13a2.73 2.73 0 0 1 1.749.584l2.962-1.185A5.6 5.6 0 0 0 15.292 10a7.526 7.526 0 0 0-7.243 6.5 5.614 5.614 0 0 0 5.659 6.5 7.526 7.526 0 0 0 7.243-6.5 6.4 6.4 0 0 0 .003-1.5"/><path fill="#00acc1" d="M26.292 10a7.526 7.526 0 0 0-7.243 6.5 5.614 5.614 0 0 0 5.659 6.5 7.526 7.526 0 0 0 7.243-6.5 5.614 5.614 0 0 0-5.659-6.5m2.681 6.137A4.515 4.515 0 0 1 24.708 20a2.65 2.65 0 0 1-2.053-.858 2.86 2.86 0 0 1-.628-2.28A4.515 4.515 0 0 1 26.292 13a2.65 2.65 0 0 1 2.053.858 2.86 2.86 0 0 1 .628 2.28Z"/></svg>',
      python:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#0288d1" d="M9.86 2A2.86 2.86 0 0 0 7 4.86v1.68h4.29c.39 0 .71.57.71.96H4.86A2.86 2.86 0 0 0 2 10.36v3.781a2.86 2.86 0 0 0 2.86 2.86h1.18v-2.68a2.85 2.85 0 0 1 2.85-2.86h5.25c1.58 0 2.86-1.271 2.86-2.851V4.86A2.86 2.86 0 0 0 14.14 2zm-.72 1.61c.4 0 .72.12.72.71s-.32.891-.72.891c-.39 0-.71-.3-.71-.89s.32-.711.71-.711"/><path fill="#fdd835" d="M17.959 7v2.68a2.85 2.85 0 0 1-2.85 2.859H9.86A2.85 2.85 0 0 0 7 15.389v3.75a2.86 2.86 0 0 0 2.86 2.86h4.28A2.86 2.86 0 0 0 17 19.14v-1.68h-4.291c-.39 0-.709-.57-.709-.96h7.14A2.86 2.86 0 0 0 22 13.64V9.86A2.86 2.86 0 0 0 19.14 7zM8.32 11.513l-.004.004.038-.004zm6.54 7.276c.39 0 .71.3.71.89a.71.71 0 0 1-.71.71c-.4 0-.72-.12-.72-.71s.32-.89.72-.89"/></svg>',
      typescript:
        '<svg xmlns="http://www.w3.org/2000/svg" xml:space="preserve" viewBox="0 0 16 16"><path fill="#0288d1" d="M2 2v12h12V2zm4 6h3v1H8v4H7V9H6zm5 0h2v1h-2v1h1a1.003 1.003 0 0 1 1 1v1a1.003 1.003 0 0 1-1 1h-2v-1h2v-1h-1a1.003 1.003 0 0 1-1-1V9a1.003 1.003 0 0 1 1-1"/></svg>',
      javascript:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path fill="#ffca28" d="M2 2v12h12V2zm6 6h1v4a1.003 1.003 0 0 1-1 1H7a1.003 1.003 0 0 1-1-1v-1h1v1h1zm3 0h2v1h-2v1h1a1.003 1.003 0 0 1 1 1v1a1.003 1.003 0 0 1-1 1h-2v-1h2v-1h-1a1.003 1.003 0 0 1-1-1V9a1.003 1.003 0 0 1 1-1"/></svg>',
      react_ts:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#0288d1" d="M16 12c7.444 0 12 2.59 12 4s-4.556 4-12 4-12-2.59-12-4 4.556-4 12-4m0-2c-7.732 0-14 2.686-14 6s6.268 6 14 6 14-2.686 14-6-6.268-6-14-6"/><path fill="#0288d1" d="M16 14a2 2 0 1 0 2 2 2 2 0 0 0-2-2"/><path fill="#0288d1" d="M10.458 5.507c2.017 0 5.937 3.177 9.006 8.493 3.722 6.447 3.757 11.687 2.536 12.392a.9.9 0 0 1-.457.1c-2.017 0-5.938-3.176-9.007-8.492C8.814 11.553 8.779 6.313 10 5.608a.9.9 0 0 1 .458-.1m-.001-2A2.87 2.87 0 0 0 9 3.875C6.13 5.532 6.938 12.304 10.804 19c3.284 5.69 7.72 9.493 10.74 9.493A2.87 2.87 0 0 0 23 28.124c2.87-1.656 2.062-8.428-1.804-15.124-3.284-5.69-7.72-9.493-10.74-9.493Z"/><path fill="#0288d1" d="M21.543 5.507a.9.9 0 0 1 .457.1c1.221.706 1.186 5.946-2.536 12.393-3.07 5.316-6.99 8.493-9.007 8.493a.9.9 0 0 1-.457-.1C8.779 25.686 8.814 20.446 12.536 14c3.07-5.316 6.99-8.493 9.007-8.493m0-2c-3.02 0-7.455 3.804-10.74 9.493C6.939 19.696 6.13 26.468 9 28.124a2.87 2.87 0 0 0 1.457.369c3.02 0 7.455-3.804 10.74-9.493C25.061 12.304 25.87 5.532 23 3.876a2.87 2.87 0 0 0-1.457-.369"/></svg>',
      react:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#00bcd4" d="M16 12c7.444 0 12 2.59 12 4s-4.556 4-12 4-12-2.59-12-4 4.556-4 12-4m0-2c-7.732 0-14 2.686-14 6s6.268 6 14 6 14-2.686 14-6-6.268-6-14-6"/><path fill="#00bcd4" d="M16 14a2 2 0 1 0 2 2 2 2 0 0 0-2-2"/><path fill="#00bcd4" d="M10.458 5.507c2.017 0 5.937 3.177 9.006 8.493 3.722 6.447 3.757 11.687 2.536 12.392a.9.9 0 0 1-.457.1c-2.017 0-5.938-3.176-9.007-8.492C8.814 11.553 8.779 6.313 10 5.608a.9.9 0 0 1 .458-.1m-.001-2A2.87 2.87 0 0 0 9 3.875C6.13 5.532 6.938 12.304 10.804 19c3.284 5.69 7.72 9.493 10.74 9.493A2.87 2.87 0 0 0 23 28.124c2.87-1.656 2.062-8.428-1.804-15.124-3.284-5.69-7.72-9.493-10.74-9.493Z"/><path fill="#00bcd4" d="M21.543 5.507a.9.9 0 0 1 .457.1c1.221.706 1.186 5.946-2.536 12.393-3.07 5.316-6.99 8.493-9.007 8.493a.9.9 0 0 1-.457-.1C8.779 25.686 8.814 20.446 12.536 14c3.07-5.316 6.99-8.493 9.007-8.493m0-2c-3.02 0-7.455 3.804-10.74 9.493C6.939 19.696 6.13 26.468 9 28.124a2.87 2.87 0 0 0 1.457.369c3.02 0 7.455-3.804 10.74-9.493C25.061 12.304 25.87 5.532 23 3.876a2.87 2.87 0 0 0-1.457-.369"/></svg>',
      json:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960"><path fill="#f9a825" d="M560-160v-80h120q17 0 28.5-11.5T720-280v-80q0-38 22-69t58-44v-14q-36-13-58-44t-22-69v-80q0-17-11.5-28.5T680-720H560v-80h120q50 0 85 35t35 85v80q0 17 11.5 28.5T840-560h40v160h-40q-17 0-28.5 11.5T800-360v80q0 50-35 85t-85 35zm-280 0q-50 0-85-35t-35-85v-80q0-17-11.5-28.5T120-400H80v-160h40q17 0 28.5-11.5T160-600v-80q0-50 35-85t85-35h120v80H280q-17 0-28.5 11.5T240-680v80q0 38-22 69t-58 44v14q36 13 58 44t22 69v80q0 17 11.5 28.5T280-240h120v80z"/></svg>',
      markdown:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#42a5f5" d="m14 10-4 3.5L6 10H4v12h4v-6l2 2 2-2v6h4V10zm12 6v-6h-4v6h-4l6 8 6-8z"/></svg>',
      yaml:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#ff5252" d="M13 9h5.5L13 3.5zM6 2h8l6 6v12c0 1.1-.9 2-2 2H6c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2m12 16v-2H9v2zm-4-4v-2H6v2z"/></svg>',
      database:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#ffca28" d="M16 24c-5.525 0-10-.9-10-2v4c0 1.1 4.475 2 10 2s10-.9 10-2v-4c0 1.1-4.475 2-10 2m0-8c-5.525 0-10-.9-10-2v4c0 1.1 4.475 2 10 2s10-.9 10-2v-4c0 1.1-4.475 2-10 2m0-12C10.477 4 6 4.895 6 6v4c0 1.1 4.475 2 10 2s10-.9 10-2V6c0-1.105-4.477-2-10-2"/></svg>',
      console:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path fill="#ff7043" d="M2 2a1 1 0 0 0-1 1v10c0 .554.446 1 1 1h12c.554 0 1-.446 1-1V3a1 1 0 0 0-1-1zm0 3h12v8H2zm1 2 2 2-2 2 1 1 3-3-3-3zm5 3.5V12h5v-1.5z"/></svg>',
      rust:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#ff7043" d="m30 12-4-2V6h-4l-2-4-4 2-4-2-2 4H6v4l-4 2 2 4-2 4 4 2v4h4l2 4 4-2 4 2 2-4h4v-4l4-2-2-4ZM6 16a9.9 9.9 0 0 1 .842-4H10v8H6.842A9.9 9.9 0 0 1 6 16m10 10a9.98 9.98 0 0 1-7.978-4H16v-2h-2v-2h4c.819.819.297 2.308 1.179 3.37a1.89 1.89 0 0 0 1.46.63h3.34A9.98 9.98 0 0 1 16 26m-2-12v-2h4a1 1 0 0 1 0 2Zm11.158 6H24a2.006 2.006 0 0 1-2-2 2 2 0 0 0-2-2 3 3 0 0 0 3-3q0-.08-.004-.161A3.115 3.115 0 0 0 19.83 10H8.022a9.986 9.986 0 0 1 17.136 10"/></svg>',
      java:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#f44336" d="M4 26h24v2H4zM28 4H7a1 1 0 0 0-1 1v13a4 4 0 0 0 4 4h10a4 4 0 0 0 4-4v-4h4a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2m0 8h-4V6h4Z"/></svg>',
      php:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#1e88e5" d="M12 18.08c-6.63 0-12-2.72-12-6.08s5.37-6.08 12-6.08S24 8.64 24 12s-5.37 6.08-12 6.08m-5.19-7.95c.54 0 .91.1 1.09.31.18.2.22.56.13 1.03-.1.53-.29.87-.58 1.09q-.42.33-1.29.33h-.87l.53-2.76zm-3.5 5.55h1.44l.34-1.75h1.23c.54 0 .98-.06 1.33-.17.35-.12.67-.31.96-.58.24-.22.43-.46.58-.73.15-.26.26-.56.31-.88.16-.78.05-1.39-.33-1.82-.39-.44-.99-.65-1.82-.65H4.59zm7.25-8.33-1.28 6.58h1.42l.74-3.77h1.14c.36 0 .6.06.71.18s.13.34.07.66l-.57 2.93h1.45l.59-3.07c.13-.62.03-1.07-.27-1.36-.3-.27-.85-.4-1.65-.4h-1.27L12 7.35zM18 10.13c.55 0 .91.1 1.09.31.18.2.22.56.13 1.03-.1.53-.29.87-.57 1.09-.29.22-.72.33-1.3.33h-.85l.5-2.76zm-3.5 5.55h1.44l.34-1.75h1.22c.55 0 1-.06 1.35-.17.35-.12.65-.31.95-.58.24-.22.44-.46.58-.73.15-.26.26-.56.32-.88.15-.78.04-1.39-.34-1.82-.36-.44-.99-.65-1.82-.65h-2.75z"/></svg>',
      html:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#e65100" d="m4 4 2 22 10 2 10-2 2-22Zm19.72 7H11.28l.29 3h11.86l-.802 9.335L15.99 25l-6.635-1.646L8.93 19h3.02l.19 2 3.86.77 3.84-.77.29-4H8.84L8 8h16Z"/></svg>',
      css:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#7e57c2" d="M20 18h-2v-2h-2v2c0 .193 0 .703 1.254 1.033A3.345 3.345 0 0 1 20 22h2v2h2v-2c0-.388-.562-.851-1.254-1.034C20.356 20.34 20 18.84 20 18m-3.254 2.966C14.356 20.34 14 18.84 14 18h-2v-2h-2v8h2v-2h4v2h2v-2c0-.388-.562-.851-1.254-1.034"/><path fill="#7e57c2" d="M24 4H4v20a4 4 0 0 0 4 4h16.16A3.84 3.84 0 0 0 28 24.16V8a4 4 0 0 0-4-4m2 14h-2v-2h-2v2c0 .193 0 .703 1.254 1.033A3.345 3.345 0 0 1 26 22v2a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2 2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2 2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2 2 2 0 0 1 2-2h2a2 2 0 0 1 2 2 2 2 0 0 1 2-2h2a2 2 0 0 1 2 2Z"/></svg>',
      vue:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#41b883" d="M1.791 3.851 12 21.471 22.209 3.936V3.85H18.24l-6.18 10.616L5.906 3.851z"/><path fill="#35495e" d="m5.907 3.851 6.152 10.617L18.24 3.851h-3.723L12.084 8.03 9.66 3.85z"/></svg>',
      docker:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#0288d1" d="M21.81 10.25c-.06-.04-.56-.43-1.64-.43-.28 0-.56.03-.84.08-.21-1.4-1.38-2.11-1.43-2.14l-.29-.17-.18.27c-.24.36-.43.77-.51 1.19-.2.8-.08 1.56.33 2.21-.49.28-1.29.35-1.46.35H2.62c-.34 0-.62.28-.62.63 0 1.15.18 2.3.58 3.38.45 1.19 1.13 2.07 2 2.61.98.6 2.59.94 4.42.94.79 0 1.61-.07 2.42-.22 1.12-.2 2.2-.59 3.19-1.16A8.3 8.3 0 0 0 16.78 16c1.05-1.17 1.67-2.5 2.12-3.65h.19c1.14 0 1.85-.46 2.24-.85.26-.24.45-.53.59-.87l.08-.24zm-17.96.99h1.76c.08 0 .16-.07.16-.16V9.5c0-.08-.07-.16-.16-.16H3.85c-.09 0-.16.07-.16.16v1.58c.01.09.07.16.16.16m2.43 0h1.76c.08 0 .16-.07.16-.16V9.5c0-.08-.07-.16-.16-.16H6.28c-.09 0-.16.07-.16.16v1.58c.01.09.07.16.16.16m2.47 0h1.75c.1 0 .17-.07.17-.16V9.5c0-.08-.06-.16-.17-.16H8.75c-.08 0-.15.07-.15.16v1.58c0 .09.06.16.15.16m2.44 0h1.77c.08 0 .15-.07.15-.16V9.5c0-.08-.06-.16-.15-.16h-1.77c-.08 0-.15.07-.15.16v1.58c0 .09.07.16.15.16M6.28 9h1.76c.08 0 .16-.09.16-.18V7.25c0-.09-.07-.16-.16-.16H6.28c-.09 0-.16.06-.16.16v1.57c.01.09.07.18.16.18m2.47 0h1.75c.1 0 .17-.09.17-.18V7.25c0-.09-.06-.16-.17-.16H8.75c-.08 0-.15.06-.15.16v1.57c0 .09.06.18.15.18m2.44 0h1.77c.08 0 .15-.09.15-.18V7.25c0-.09-.07-.16-.15-.16h-1.77c-.08 0-.15.06-.15.16v1.57c0 .09.07.18.15.18m0-2.28h1.77c.08 0 .15-.07.15-.16V5c0-.1-.07-.17-.15-.17h-1.77c-.08 0-.15.06-.15.17v1.56c0 .08.07.16.15.16m2.46 4.52h1.76c.09 0 .16-.07.16-.16V9.5c0-.08-.07-.16-.16-.16h-1.76c-.08 0-.15.07-.15.16v1.58c0 .09.07.16.15.16"/></svg>',
      git:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#e64a19" d="M13.172 2.828 11.78 4.22l1.91 1.91 2 2A2.986 2.986 0 0 1 20 10.81a3.25 3.25 0 0 1-.31 1.31l2.06 2a2.68 2.68 0 0 1 3.37.57 2.86 2.86 0 0 1 .88 2.117 3.02 3.02 0 0 1-.856 2.109A2.9 2.9 0 0 1 23 19.81a2.93 2.93 0 0 1-2.13-.87 2.694 2.694 0 0 1-.56-3.38l-2-2.06a3 3 0 0 1-.31.12V20a3 3 0 0 1 1.44 1.09 2.92 2.92 0 0 1 .56 1.72 2.88 2.88 0 0 1-.878 2.128 2.98 2.98 0 0 1-2.048.871 2.981 2.981 0 0 1-2.514-4.719A3 3 0 0 1 16 20v-6.38a2.96 2.96 0 0 1-1.44-1.09 2.9 2.9 0 0 1-.56-1.72 2.9 2.9 0 0 1 .31-1.31l-3.9-3.9-7.579 7.572a4 4 0 0 0-.001 5.658l10.342 10.342a4 4 0 0 0 5.656 0l10.344-10.344a4 4 0 0 0 0-5.656L18.828 2.828a4 4 0 0 0-5.656 0"/></svg>',
      image:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path fill="#26a69a" d="M8.5 6h4l-4-4zM3.875 1H9.5l4 4v8.6c0 .773-.616 1.4-1.375 1.4h-8.25c-.76 0-1.375-.627-1.375-1.4V2.4c0-.777.612-1.4 1.375-1.4M4 13.6h8V8l-2.625 2.8L8 9.4zm1.25-7.7c-.76 0-1.375.627-1.375 1.4s.616 1.4 1.375 1.4c.76 0 1.375-.627 1.375-1.4S6.009 5.9 5.25 5.9"/></svg>',
      pdf:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#ef5350" d="M13 9h5.5L13 3.5zM6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2m4.93 10.44c.41.9.93 1.64 1.53 2.15l.41.32c-.87.16-2.07.44-3.34.93l-.11.04.5-1.04c.45-.87.78-1.66 1.01-2.4m6.48 3.81c.18-.18.27-.41.28-.66.03-.2-.02-.39-.12-.55-.29-.47-1.04-.69-2.28-.69l-1.29.07-.87-.58c-.63-.52-1.2-1.43-1.6-2.56l.04-.14c.33-1.33.64-2.94-.02-3.6a.85.85 0 0 0-.61-.24h-.24c-.37 0-.7.39-.79.77-.37 1.33-.15 2.06.22 3.27v.01c-.25.88-.57 1.9-1.08 2.93l-.96 1.8-.89.49c-1.2.75-1.77 1.59-1.88 2.12-.04.19-.02.36.05.54l.03.05.48.31.44.11c.81 0 1.73-.95 2.97-3.07l.18-.07c1.03-.33 2.31-.56 4.03-.75 1.03.51 2.24.74 3 .74.44 0 .74-.11.91-.3m-.41-.71.09.11c-.01.1-.04.11-.09.13h-.04l-.19.02c-.46 0-1.17-.19-1.9-.51.09-.1.13-.1.23-.1 1.4 0 1.8.25 1.9.35M7.83 17c-.65 1.19-1.24 1.85-1.69 2 .05-.38.5-1.04 1.21-1.69zm3.02-6.91c-.23-.9-.24-1.63-.07-2.05l.07-.12.15.05c.17.24.19.56.09 1.1l-.03.16-.16.82z"/></svg>',
      table:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#8bc34a" d="M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2m7 1.5V9h5.5zm4 7.5h-4v2h1l-2 1.67L10 13h1v-2H7v2h1l3 2.5L8 18H7v2h4v-2h-1l2-1.67L14 18h-1v2h4v-2h-1l-3-2.5 3-2.5h1z"/></svg>',
      toml:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path fill="#cfd8dc" d="M4 6V4h8v2H9v7H7V6z"/><path fill="#ef5350" d="M4 1v1H2v12h2v1H1V1zm8 0v1h2v12h-2v1h3V1z"/></svg>',
      settings:
        '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/><path fill="#42a5f5" d="M19.43 12.98c.04-.32.07-.64.07-.98s-.03-.66-.07-.98l2.11-1.65c.19-.15.24-.42.12-.64l-2-3.46a.5.5 0 0 0-.61-.22l-2.49 1c-.52-.4-1.08-.73-1.69-.98l-.38-2.65A.49.49 0 0 0 14 2h-4c-.25 0-.46.18-.49.42l-.38 2.65c-.61.25-1.17.59-1.69.98l-2.49-1a.6.6 0 0 0-.18-.03c-.17 0-.34.09-.43.25l-2 3.46c-.13.22-.07.49.12.64l2.11 1.65c-.04.32-.07.65-.07.98s.03.66.07.98l-2.11 1.65c-.19.15-.24.42-.12.64l2 3.46a.5.5 0 0 0 .61.22l2.49-1c.52.4 1.08.73 1.69.98l.38 2.65c.03.24.24.42.49.42h4c.25 0 .46-.18.49-.42l.38-2.65c.61-.25 1.17-.59 1.69-.98l2.49 1q.09.03.18.03c.17 0 .34-.09.43-.25l2-3.46c.12-.22.07-.49-.12-.64zm-1.98-1.71c.04.31.05.52.05.73s-.02.43-.05.73l-.14 1.13.89.7 1.08.84-.7 1.21-1.27-.51-1.04-.42-.9.68c-.43.32-.84.56-1.25.73l-1.06.43-.16 1.13-.2 1.35h-1.4l-.19-1.35-.16-1.13-1.06-.43c-.43-.18-.83-.41-1.23-.71l-.91-.7-1.06.43-1.27.51-.7-1.21 1.08-.84.89-.7-.14-1.13c-.03-.31-.05-.54-.05-.74s.02-.43.05-.73l.14-1.13-.89-.7-1.08-.84.7-1.21 1.27.51 1.04.42.9-.68c.43-.32.84-.56 1.25-.73l1.06-.43.16-1.13.2-1.35h1.39l.19 1.35.16 1.13 1.06.43c.43.18.83.41 1.23.71l.91.7 1.06-.43 1.27-.51.7 1.21-1.07.85-.89.7zM12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4m0 6c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2"/></svg>',
      xml:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#8bc34a" d="M13 9h5.5L13 3.5zM6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4c0-1.11.89-2 2-2m.12 13.5 3.74 3.74 1.42-1.41-2.33-2.33 2.33-2.33-1.42-1.41zm11.16 0-3.74-3.74-1.42 1.41 2.33 2.33-2.33 2.33 1.42 1.41z"/></svg>',
      readme:
        '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 16 16"><path d="M0 0h24v24H0z"/><path fill="#42a5f5" d="M8 1C4.136 1 1 4.136 1 8s3.136 7 7 7 7-3.136 7-7-3.136-7-7-7m1 11H7V7.5h2zm0-6H7V4h2z"/></svg>'
    }

    /** 扩展名 → 图标名。 */
    const LANG_EXTENSIONS = {
      go: 'go',
      py: 'python', pyw: 'python',
      ts: 'typescript', mts: 'typescript', cts: 'typescript',
      tsx: 'react_ts', jsx: 'react',
      js: 'javascript', mjs: 'javascript', cjs: 'javascript',
      json: 'json', jsonl: 'json', json5: 'json',
      md: 'markdown', mdx: 'markdown',
      yaml: 'yaml', yml: 'yaml',
      sql: 'database', db: 'database', sqlite: 'database',
      sh: 'console', bash: 'console', zsh: 'console', fish: 'console',
      rs: 'rust',
      java: 'java',
      php: 'php',
      html: 'html', htm: 'html',
      css: 'css',
      vue: 'vue',
      xml: 'xml',
      svg: 'image',
      toml: 'toml',
      ini: 'settings', conf: 'settings', env: 'settings',
      png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', webp: 'image', ico: 'image',
      pdf: 'pdf',
      txt: 'document', log: 'document',
      lock: 'document'
    }

    /** 特殊文件名 → 图标名。 */
    const LANG_FILE_NAMES = {
      dockerfile: 'docker',
      'docker-compose.yml': 'docker',
      'docker-compose.yaml': 'docker',
      readme: 'readme',
      'readme.md': 'readme',
      license: 'document',
      '.gitignore': 'git',
      '.gitattributes': 'git',
      '.env': 'settings',
      '.env.local': 'settings',
      '.npmrc': 'settings',
      'package.json': 'json',
      'tsconfig.json': 'json'
    }

    const langSrcCache = {}

    function langIconSrc(name) {
      const icon = LANG_ICON_SVGS[name] ? name : 'document'
      if (langSrcCache[icon]) return langSrcCache[icon]
      const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(LANG_ICON_SVGS[icon])
      langSrcCache[icon] = src
      return src
    }

    function langIconForPath(filePath) {
      let text = String(filePath || '').trim()
      if (!text) return 'document'
      const arrow = text.lastIndexOf('→')
      if (arrow !== -1) text = text.slice(arrow + 1).trim()
      const leaf = text.split('/').pop().split('\\').pop().toLowerCase()
      if (LANG_FILE_NAMES[leaf]) return LANG_FILE_NAMES[leaf]
      const dot = leaf.lastIndexOf('.')
      if (dot <= 0) return 'document'
      return LANG_EXTENSIONS[leaf.slice(dot + 1)] || 'document'
    }

    /* ============================================================
     * 二、运行时：把配置应用到页面
     * ============================================================ */

    function installPanelStyles() {
      if (document.querySelector('style[data-nan-suite-panel]')) return
      const style = document.createElement('style')
      style.setAttribute('data-nan-suite-panel', '1')
      style.textContent = PANEL_CSS
      document.head.appendChild(style)
    }

    const PANEL_CSS = `
      .nan-root { box-sizing: border-box; height: calc(100vh - 48px); height: calc(100dvh - 48px); max-width: 920px; margin: 0 auto; padding: 28px 24px 96px; overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; color: var(--dsw-alias-label-primary); font-size: 14px; }
      .nan-head { margin-bottom: 18px; }
      .nan-title { margin: 0; font-size: 22px; font-weight: 600; line-height: 1.3; }
      .nan-sub { margin: 6px 0 0; color: var(--dsw-alias-label-tertiary); font-size: 13px; }
      .nan-section { border: 0.5px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-lg, 12px); padding: 14px 16px; margin-bottom: 14px; background: var(--dsw-alias-bg-base); }
      .nan-section-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 6px; }
      .nan-section-title { margin: 0; font-size: 15px; font-weight: 600; }
      .nan-section-desc { margin: 3px 0 0; color: var(--dsw-alias-label-tertiary); font-size: 12px; }
      .nan-row { display: flex; align-items: center; gap: 12px; padding: 9px 0; border-top: 0.5px solid var(--dsw-alias-border-l2); }
      .nan-row:first-of-type { border-top: none; }
      .nan-row-text { flex: 1 1 auto; min-width: 0; }
      .nan-row-title { font-size: 13px; }
      .nan-row-desc { margin-top: 2px; color: var(--dsw-alias-label-tertiary); font-size: 12px; }
      .nan-switch { position: relative; flex: none; width: 38px; height: 22px; padding: 0; border: none; border-radius: 11px; background: var(--dsw-alias-border-l3); cursor: pointer; transition: background 120ms ease; }
      .nan-switch[aria-checked="true"] { background: var(--dsw-alias-state-success-primary); }
      .nan-switch i { position: absolute; top: 2px; left: 2px; width: 18px; height: 18px; border-radius: 50%; background: #fff; transition: transform 120ms ease; }
      .nan-switch[aria-checked="true"] i { transform: translateX(16px); }
      .nan-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; margin-top: 8px; }
      .nan-field { display: flex; flex-direction: column; gap: 4px; }
      .nan-field-label { color: var(--dsw-alias-label-tertiary); font-size: 11px; }
      .nan-color-row { display: flex; align-items: center; gap: 8px; }
      .nan-color { width: 28px; height: 26px; padding: 0; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 7px; background: none; cursor: pointer; }
      .nan-input { min-width: 0; padding: 5px 8px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 7px; background: var(--dsw-alias-bg-overlay, transparent); color: inherit; font: inherit; font-size: 12px; }
      .nan-input:focus { outline: 1px solid var(--dsw-alias-label-caption); outline-offset: 0; }
      .nan-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
      .nan-chip { padding: 4px 10px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 999px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer; }
      .nan-chip[aria-pressed="true"] { border-color: var(--dsw-alias-state-success-primary); color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); }
      .nan-preset { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
      .nan-btn { padding: 5px 12px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer; }
      .nan-btn:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l3); }
      .nan-foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 18px; color: var(--dsw-alias-label-tertiary); font-size: 12px; }
      .nan-note { margin-top: 6px; color: var(--dsw-alias-label-tertiary); font-size: 12px; }
      .nan-warn { color: var(--dsw-alias-state-error-primary); }
      .nan-textarea { box-sizing: border-box; width: 100%; min-height: 280px; resize: vertical; padding: 10px 12px; margin-top: 8px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-overlay, transparent); color: inherit; font: inherit; font-size: 12px; line-height: 1.6; outline: none; }
      .nan-textarea:focus { outline: 1px solid var(--dsw-alias-label-caption); outline-offset: 0; }
      .nan-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 8px; }

      /* ---- 移动端兼容：Safari 不支持 CSS Anchor Positioning 时的兜底 ----
         模型菜单和子智能体面板都靠 anchor()/position-anchor 定位；
         iOS Safari 17 及以下不支持，会掉到 left:12px/top:12px 或视口底部。
         这里在不支持的环境里统一改成底部弹出，全宽、可滚动。 */
      @supports not (position-anchor: --x) {
        div[style*="--dsh-model-anchor"],
        [data-subagent-panel] {
          position: fixed !important;
          top: auto !important;
          left: 12px !important;
          right: 12px !important;
          bottom: calc(12px + env(safe-area-inset-bottom, 0px)) !important;
          width: calc(100vw - 24px) !important;
          min-width: 0 !important;
          max-width: none !important;
          max-height: min(60dvh, 420px) !important;
          margin: 0 !important;
          z-index: 1200 !important;
        }
        [data-subagent-panel] {
          max-height: min(70dvh, 560px) !important;
        }
      }

      /* ---- 移动端：会话顶部 tab 全部显示，横向滚动 ----
         DSH 按 (行宽 - 48) / 120 计算能显示几个 tab，窄屏会把 Context/Fleet 收进 ...。
         这里把 tab 行撑到 4 个 tab 的宽度并让 header 横向滚动，四个 tab 都直接可见。 */
      @media (max-width: 767px) {
        header:has([data-conversation-tabs]) { overflow-x: auto; overflow-y: hidden; }
        header [class*="tabs"]:has(> [data-conversation-tabs]) { width: 640px; min-width: 640px; }
      }

    `

    // 模型/思考参数胶囊的样式单独成表，方便从设置面板开关（关掉即恢复 DSH 原生模型按钮）。
    const MODEL_CHIP_CSS = `
      /* 保留原生模型按钮和菜单锚点。两侧工具先占位，中间只分配剩余宽度。 */
      [data-composer-card] [class$="_row"]:has([data-slot="conversation.input.model"]) {
        column-gap: 8px;
      }
      [data-composer-card] [class$="_trailing"]:has([class*="_standardControls"]:not([hidden]) [data-slot="conversation.input.model"]) {
        flex: 1 0 148px;
        justify-content: flex-end;
        gap: 8px;
      }
      [data-composer-card] [class$="_activity"]:has(> [data-slot="conversation.input.activity"]:only-child:empty) {
        display: none;
      }
      [data-composer-card] [class*="_standardControls"]:has([data-slot="conversation.input.model"]) {
        flex: 1 1 0;
        justify-content: flex-end;
      }
      [data-slot="conversation.input.model"] > div {
        flex: 1 1 0;
        max-width: 196px;
        container-type: inline-size;
      }
      @container (max-width: 380px) {
        [data-composer-card] [class$="_tools"]:has([data-slot="conversation.input.left"]) { gap: 4px; }
        [data-slot="conversation.input.permission"] button,
        [data-slot="conversation.input.left"] > button { padding-inline: 3px; }
      }
      [data-slot="conversation.input.model"] > div > button {
        display: flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: 100%;
        height: 30px;
        padding: 0 5px;
        gap: 4px;
        border-radius: 999px;
        border: 1px solid var(--dsw-alias-border-l2);
        color: var(--dsw-alias-label-secondary);
        font-size: clamp(12px, 8cqi, 13px);
        line-height: 18px;
        white-space: nowrap;
        overflow: hidden;
      }
      @container (max-width: 155px) {
        [data-slot="conversation.input.model"] > div > button {
          padding-inline: 3px;
          gap: 3px;
          letter-spacing: -.15px;
        }
      }
      [data-slot="conversation.input.model"] button > svg { display: none; }
      [data-slot="conversation.input.model"] button > [class*="triggerLabel"],
      [data-slot="conversation.input.model"] button > [class*="triggerEffort"] {
        display: block;
        flex: 0 1 auto;
        color: inherit;
        text-align: center;
      }
      [data-slot="conversation.input.model"] button > [class*="triggerEffort"] { flex: none; }
      [data-slot="conversation.input.model"] button > [class*="triggerEffort"]:not(:empty)::before {
        content: "·";
        margin-inline-end: 4px;
      }
    `

    function applyModelChipStyle(cfg) {
      const existing = document.querySelector('style[data-nan-model-chip]')
      if (cfg.modelChipEnabled === false) {
        if (existing) existing.remove()
        return
      }
      if (existing) return
      const style = document.createElement('style')
      style.setAttribute('data-nan-model-chip', '1')
      style.textContent = MODEL_CHIP_CSS
      document.head.appendChild(style)
    }

    // ---- 工具行配色 CSS ----
    function buildColorCss(cfg) {
      if (!cfg.colorsEnabled) return ''
      const tools = Array.isArray(cfg.colorTools) ? cfg.colorTools : []
      if (!tools.length) return ''
      const blocks = []
      const modes = [
        { scope: '', c: { title: cfg.lightTitle, weight: cfg.lightTitleWeight, icon: cfg.lightIcon, path: cfg.lightPath, meta: cfg.lightMeta, added: cfg.lightAdded, removed: cfg.lightRemoved } },
        { scope: 'body[data-ds-dark-theme] ', c: { title: cfg.darkTitle, weight: cfg.darkTitleWeight, icon: cfg.darkIcon, path: cfg.darkPath, meta: cfg.darkMeta, added: cfg.darkAdded, removed: cfg.darkRemoved } }
      ]
      modes.forEach((mode) => {
        tools.forEach((tool) => {
          ;[mode.scope + '[data-tool="' + tool + '"]', mode.scope + '[data-variant="' + tool + '"]'].forEach((root) => {
            const head = root + ' [data-disclosure-header] '
            blocks.push([
              head + '[class*="title"] { color: ' + mode.c.title + '; font-weight: ' + mode.c.weight + '; }',
              head + '[class*="leading"] { color: ' + mode.c.icon + '; }',
              head + '[class*="fileLink"], ' + head + '[class*="fileLinks"], ' + head + '[class*="fileTargetLink"], '
                + head + '[class*="summary"]:not([class*="summarySuffix"]):not([class*="errorSummary"]):not([class*="stoppedSummary"]) { color: ' + mode.c.path + '; }',
              head + '[class*="summarySuffix"]:not([class*="diffStat"]) { color: ' + mode.c.meta + '; }',
              head + '[class*="diffAdded"] { color: ' + mode.c.added + ' !important; }',
              head + '[class*="diffRemoved"] { color: ' + mode.c.removed + ' !important; }'
            ].join('\n'))
            if (cfg.statSize) blocks.push(head + '[class*="diffStat"] { font-size: ' + cfg.statSize + '; }')
            if (cfg.statWeight) blocks.push(head + '[class*="diffStat"] { font-weight: ' + cfg.statWeight + '; }')
            if (cfg.metaSize) blocks.push(head + '[class*="summarySuffix"]:not([class*="diffStat"]) { font-size: ' + cfg.metaSize + '; }')
          })
        })
      })
      return blocks.join('\n')
    }

    function applyColorCss(cfg) {
      let style = document.querySelector('style[data-nan-suite-colors]')
      const css = buildColorCss(cfg)
      if (!css) {
        if (style) style.textContent = ''
        return
      }
      if (!style) {
        style = document.createElement('style')
        style.setAttribute('data-nan-suite-colors', '1')
        document.head.appendChild(style)
      }
      style.textContent = css
    }

    // ---- 文件语言图标 ----
    function decorateLangNode(node, cfg) {
      if (!node || node.querySelector('[data-dsh-lang-icon]')) return
      const label = (node.textContent || '').trim()
      if (!label) return
      const name = langIconForPath(label)
      const img = document.createElement('img')
      img.setAttribute('data-dsh-lang-icon', name)
      img.alt = ''
      img.src = langIconSrc(name)
      img.style.cssText = 'width:' + cfg.langSize + 'px;height:' + cfg.langSize + 'px;flex:none;display:inline-block;'
        + 'margin-right:' + cfg.langGap + 'px;vertical-align:' + cfg.langAlign + ';border-radius:3px'
      node.insertBefore(img, node.firstChild)
    }

    function decorateLangIcons(cfg) {
      if (!cfg.langEnabled) {
        document.querySelectorAll('img[data-dsh-lang-icon]').forEach((node) => node.remove())
        return
      }
      const tools = Array.isArray(cfg.langTools) ? cfg.langTools : []
      tools.forEach((tool) => {
        document.querySelectorAll('[data-tool="' + tool + '"]').forEach((row) => {
          const nodes = row.querySelectorAll('button[class*="fileLink"], button[class*="fileTargetLink"]')
          if (nodes.length) {
            nodes.forEach((node) => decorateLangNode(node, cfg))
            return
          }
          const summary = row.querySelector('[data-disclosure-header] [class*="summary"]:not([class*="summarySuffix"])')
          if (summary) decorateLangNode(summary, cfg)
        })
      })
    }

    let langTimer = 0
    let langObserver = null

    function startLangIcons(cfg) {
      if (langObserver) return
      decorateLangIcons(cfg)
      langObserver = new MutationObserver(() => {
        clearTimeout(langTimer)
        langTimer = setTimeout(() => decorateLangIcons(runtimeConfig), 200)
      })
      langObserver.observe(document.body, { childList: true, subtree: true })
    }

    // ---- Enter 换行 ----
    function hasVisibleComposerPopup() {
      const items = document.querySelectorAll('[role="listbox"], [role="menu"], [role="option"], [role="menuitem"]')
      for (let i = 0; i < items.length; i += 1) {
        const rect = items[i].getBoundingClientRect()
        if (rect.width > 0 && rect.height > 0) return true
      }
      return false
    }

    function installEnterNewline(getConfig) {
      document.addEventListener('keydown', (event) => {
        if (!getConfig().enterNewline) return
        if (event.key !== 'Enter') return
        if (event.isComposing || event.keyCode === 229) return
        if (event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return
        const target = event.target
        if (!target || !target.closest) return
        const editor = target.closest('[contenteditable="true"]')
        if (!editor) return
        if (!editor.hasAttribute('data-placeholder')) return
        if (target.closest('[data-question-key]')) return
        if (hasVisibleComposerPopup()) return
        try {
          Object.defineProperty(event, 'shiftKey', { value: true, configurable: true })
        } catch (error) {
          /* 不支持覆盖事件属性时保持 DSH 原行为 */
        }
      }, true)
    }

    // ---- 切后台刷新 ----
    function installRefresh(getConfig) {
      let hiddenAt = 0
      let suspended = false
      let stuckTimer = 0
      let stuckDeadline = 0

      const isStuck = () => {
        const text = (document.body && document.body.innerText) || ''
        return ['载入历史…', '载入历史...', 'Loading history…', 'Loading history...'].some((item) => text.indexOf(item) !== -1)
      }
      const clearStuck = () => {
        if (stuckTimer) clearInterval(stuckTimer)
        stuckTimer = 0
        stuckDeadline = 0
      }
      const reload = () => {
        clearStuck()
        try { window.location.reload() } catch (error) { /* 忽略 */ }
      }
      const startStuck = () => {
        const cfg = getConfig()
        clearStuck()
        stuckDeadline = Date.now() + cfg.stuckCheckSec * 1000
        stuckTimer = setInterval(() => {
          if (!isStuck()) { clearStuck(); return }
          if (Date.now() >= stuckDeadline) reload()
        }, Math.max(120, cfg.stuckTickMs))
      }
      const onHidden = () => {
        if (suspended) return
        suspended = true
        hiddenAt = Date.now()
        clearStuck()
      }
      const onVisible = () => {
        if (!suspended) return
        suspended = false
        const duration = Date.now() - hiddenAt
        hiddenAt = 0
        if (!getConfig().refreshEnabled) return
        if (duration >= getConfig().hiddenThresholdSec * 1000) { reload(); return }
        startStuck()
      }
      document.addEventListener('visibilitychange', () => {
        if (!getConfig().refreshEnabled) return
        if (document.visibilityState === 'hidden') onHidden()
        else onVisible()
      })
      window.addEventListener('pagehide', onHidden)
      window.addEventListener('pageshow', (event) => { if (!event || !event.persisted) onVisible() })
      document.addEventListener('freeze', onHidden)
      document.addEventListener('resume', onVisible)
      window.addEventListener('online', () => { if (suspended) onVisible() })
    }

    // ---- 提问卡片作答缓存（脚本逻辑移植） ----
    // 结构：localStorage 里按会话保存每张卡片的作答进度，刷新后按题号顺序回填。
    const QC_KEY = 'dsh.question-cache.v1'
    const QC_VERSION = 1
    let runtimeConfig = {}

    // 其余提问缓存函数在文件后半部分补充

    /* ============================================================
     * 三、面板 UI
     * ============================================================ */

    function useFormValue(form) {
      const snapshot = React.useSyncExternalStore(
        (callback) => form.subscribe(callback),
        () => form.getSnapshot(),
        () => form.getSnapshot()
      )
      return snapshot.value || {}
    }

    function Switch({ checked, onChange, label }) {
      return h('button', {
        type: 'button',
        className: 'nan-switch',
        role: 'switch',
        'aria-checked': checked ? 'true' : 'false',
        'aria-label': label,
        onClick: () => onChange(!checked)
      }, h('i'))
    }

    function Field({ label, children }) {
      return h('label', { className: 'nan-field' }, h('span', { className: 'nan-field-label' }, label), children)
    }

    function ColorField({ label, value, onChange }) {
      const safe = /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#000000'
      return h(Field, { label }, h('span', { className: 'nan-color-row' },
        h('input', { type: 'color', className: 'nan-color', value: safe, onChange: (event) => onChange(event.target.value) }),
        h('input', { className: 'nan-input', value, spellCheck: false, onChange: (event) => onChange(event.target.value) })
      ))
    }

    function NumberField({ label, value, min, max, step, onChange }) {
      // 输入中保留原始文本（包括 "0."），否则受控 value 会因 Number('') 变 0 而打断输入。
      const [text, setText] = React.useState(value === undefined || value === null ? '' : String(value))
      const editing = React.useRef(false)
      React.useEffect(() => {
        if (!editing.current) setText(value === undefined || value === null ? '' : String(value))
      }, [value])
      return h(Field, { label }, h('input', {
        type: 'text',
        inputMode: Number(step) < 1 ? 'decimal' : 'numeric',
        className: 'nan-input',
        value: text,
        spellCheck: false,
        onFocus: () => { editing.current = true },
        onBlur: () => {
          editing.current = false
          setText(value === undefined || value === null ? '' : String(value))
        },
        onChange: (event) => {
          const raw = event.target.value
          setText(raw)
          const next = Number(raw)
          if (raw.trim() !== '' && Number.isFinite(next)) onChange(next)
        }
      }))
    }

    function TextField({ label, value, placeholder, onChange }) {
      return h(Field, { label }, h('input', {
        className: 'nan-input', value, placeholder, spellCheck: false,
        onChange: (event) => onChange(event.target.value)
      }))
    }

    function Row({ title, desc, children }) {
      return h('div', { className: 'nan-row' },
        h('div', { className: 'nan-row-text' },
          h('div', { className: 'nan-row-title' }, title),
          desc ? h('div', { className: 'nan-row-desc' }, desc) : null),
        children)
    }

    function Section({ title, desc, children }) {
      return h('section', { className: 'nan-section' },
        h('div', { className: 'nan-section-head' },
          h('div', null,
            h('h2', { className: 'nan-section-title' }, title),
            desc ? h('p', { className: 'nan-section-desc' }, desc) : null)),
        children)
    }

    function ToolChips({ value, onChange }) {
      const selected = Array.isArray(value) ? value : []
      return h('div', { className: 'nan-chips' }, TOOL_OPTIONS.map((tool) => h('button', {
        key: tool.id,
        type: 'button',
        className: 'nan-chip',
        'aria-pressed': selected.indexOf(tool.id) === -1 ? 'false' : 'true',
        onClick: () => {
          const next = selected.indexOf(tool.id) === -1
            ? selected.concat(tool.id)
            : selected.filter((id) => id !== tool.id)
          onChange(next)
        }
      }, tool.label)))
    }

    function ColorGroup({ mode, cfg, set }) {
      const prefix = mode === 'light' ? 'light' : 'dark'
      return h(React.Fragment, null,
        h('div', { className: 'nan-grid' },
          h(ColorField, { label: '动作名', value: cfg[prefix + 'Title'], onChange: (v) => set(prefix + 'Title', v) }),
          h(ColorField, { label: '行首图标', value: cfg[prefix + 'Icon'], onChange: (v) => set(prefix + 'Icon', v) }),
          h(ColorField, { label: '文件路径', value: cfg[prefix + 'Path'], onChange: (v) => set(prefix + 'Path', v) }),
          h(ColorField, { label: '文件大小', value: cfg[prefix + 'Meta'], onChange: (v) => set(prefix + 'Meta', v) }),
          h(ColorField, { label: '+N', value: cfg[prefix + 'Added'], onChange: (v) => set(prefix + 'Added', v) }),
          h(ColorField, { label: '−N', value: cfg[prefix + 'Removed'], onChange: (v) => set(prefix + 'Removed', v) })
        ),
        h('div', { className: 'nan-grid' },
          h(NumberField, { label: '动作名字重', value: cfg[prefix + 'TitleWeight'], min: 300, max: 800, step: 100, onChange: (v) => set(prefix + 'TitleWeight', v) })
        ))
    }

    /** 「楠」面板的模型压缩阈值卡片：读写 dsh-nan-suite 的 compactionPolicies，并显示估算阈值。 */
    function CompactionPolicySection({ form, cfg, catalog, contextWindows }) {
      let policies = []
      try {
        const raw = typeof cfg.compactionPolicies === 'string' ? cfg.compactionPolicies.trim() : ''
        const parsed = raw === '' ? [] : JSON.parse(raw)
        if (Array.isArray(parsed)) policies = parsed
      } catch (error) { policies = [] }
      const [provider, setProvider] = React.useState('')
      const [model, setModel] = React.useState('')
      const [ratio, setRatio] = React.useState('0.8')
      const [headroom, setHeadroom] = React.useState('65536')
      const [maxTokens, setMaxTokens] = React.useState('65536')
      const selectedKey = provider && model ? provider + '::' + model : ''
      const modelOptions = []
      if (catalog && catalog.groups) {
        catalog.groups.forEach((group) => group.models.forEach((item) => modelOptions.push({ value: group.id + '::' + item.id, label: group.name + ' / ' + item.name })))
      }
      const pickModel = (value) => {
        if (!value) { setProvider(''); setModel(''); return }
        const parts = value.split('::')
        const nextModel = parts.slice(1).join('::')
        setProvider(parts[0]); setModel(nextModel)
        const existing = policies.find((item) => item.provider === parts[0] && item.model === nextModel)
        if (existing) {
          setRatio(String(existing.thresholdRatio === undefined ? 0.8 : existing.thresholdRatio))
          setHeadroom(String(existing.headroomTokens === undefined ? 65536 : existing.headroomTokens))
          setMaxTokens(String(existing.maxTokens === undefined ? 65536 : existing.maxTokens))
        } else {
          setRatio('0.8'); setHeadroom('65536'); setMaxTokens('65536')
        }
      }
      const save = () => {
        if (!provider || !model) return
        const next = policies.filter((item) => !(item.provider === provider && item.model === model))
        next.push({ provider, model, thresholdRatio: Number(ratio), headroomTokens: Number(headroom), maxTokens: Number(maxTokens) })
        void form.set('compactionPolicies', JSON.stringify(next))
      }
      const remove = (item) => {
        void form.set('compactionPolicies', JSON.stringify(policies.filter((p) => !(p.provider === item.provider && p.model === item.model))))
      }
      const thresholdOf = (item, contextWindow) => {
        if (!Number.isFinite(contextWindow)) return null
        const r = Number.isFinite(item.thresholdRatio) ? item.thresholdRatio : 0.8
        const h = Number.isFinite(item.headroomTokens) ? item.headroomTokens : 65536
        return Math.floor(Math.min(contextWindow * r, contextWindow - h))
      }
      const fmtK = (n) => (n / 1000).toFixed(1) + 'k（' + n + '）'
      const selectedWindow = contextWindows[selectedKey]
      const ratioNumber = Number(ratio)
      const headroomNumber = Number(headroom)
      const byRatio = selectedWindow && Number.isFinite(ratioNumber) ? Math.floor(selectedWindow * ratioNumber) : null
      const byHeadroom = selectedWindow && Number.isFinite(headroomNumber) ? Math.floor(selectedWindow - headroomNumber) : null
      const preview = byRatio === null || byHeadroom === null ? null : Math.min(byRatio, byHeadroom)
      const previewText = selectedWindow
        ? '该模型 contextWindow=' + selectedWindow + '：窗口×比例 = ' + (byRatio === null ? '—' : byRatio) + '，窗口−余量 = ' + (byHeadroom === null ? '—' : byHeadroom) + ' → 取小 ≈ ' + (preview === null ? '—' : fmtK(preview))
        : (selectedKey ? '该模型未在 llm-pi-ai 配置里设置 contextWindow，无法估算' : '选择模型后显示估算阈值')
      return h(Section, { title: '模型压缩阈值', desc: '写 preset-standard 的 compaction-basic.modelPolicies；未设置时用 DSH 全局默认（thresholdRatio 0.8 / headroomTokens 65536）。估算时输出预留按 0。' },
        policies.length === 0
          ? h('p', { className: 'nan-note' }, '暂无模型专用策略（全局默认）。')
          : h('div', null, policies.map((item) => {
            const w = contextWindows[item.provider + '::' + item.model]
            const t = thresholdOf(item, w)
            return h('div', { className: 'nan-row', key: item.provider + '::' + item.model },
              h('div', { className: 'nan-row-text' },
                h('div', { className: 'nan-row-title' }, item.provider + ' / ' + item.model),
                h('div', { className: 'nan-row-desc' }, '阈值 ' + (t === null ? '（缺 contextWindow）' : '≈ ' + fmtK(t)) + ' · 比例 ' + (item.thresholdRatio === undefined ? 0.8 : item.thresholdRatio) + ' · 余量 ' + (item.headroomTokens === undefined ? 65536 : item.headroomTokens) + ' · maxTokens ' + (item.maxTokens === undefined ? 65536 : item.maxTokens)),
                h('div', { className: 'nan-row-desc' }, w ? '上下文窗口：' + w : '上下文窗口：未在 llm-pi-ai 配置里找到')),
              h('button', { type: 'button', className: 'nan-btn', onClick: () => remove(item) }, '移除'))
          })),
        h('div', { className: 'nan-grid' },
          h('label', { className: 'nan-field' },
            h('span', { className: 'nan-field-label' }, '模型'),
            h('select', { className: 'nan-input', value: selectedKey, onChange: (event) => pickModel(event.target.value) },
              h('option', { value: '' }, catalog ? '请选择模型' : '正在读取模型列表…'),
              modelOptions.map((option) => h('option', { key: option.value, value: option.value }, option.label)))),
          h(NumberField, { label: '阈值比例 thresholdRatio', value: ratio, min: 0, max: 1, step: 0.01, onChange: (v) => setRatio(v) }),
          h(NumberField, { label: '余量 headroomTokens', value: headroom, min: 0, max: 500000, step: 1000, onChange: (v) => setHeadroom(v) }),
          h(NumberField, { label: '摘要上限 maxTokens', value: maxTokens, min: 1, max: 200000, step: 1000, onChange: (v) => setMaxTokens(v) })),
        h('div', { className: 'nan-actions' },
          h('button', { type: 'button', className: 'nan-btn', onClick: save }, '添加 / 更新策略'),
          h('span', { className: 'nan-note' }, previewText)),
        h('p', { className: 'nan-note' }, '阈值公式：floor(min(contextWindow × thresholdRatio, contextWindow − 输出预留 − headroomTokens))；这里输出预留按 0 估算。'))
    }

    function Panel({ form, loadModels, contextForm }) {
      const cfg = useFormValue(form)
      const contextCfg = useFormValue(contextForm) || {}
      const contextWindows = React.useMemo(() => {
        const map = {}
        try {
          const providers = contextCfg.providers || {}
          Object.keys(providers).forEach((providerId) => {
            const provider = providers[providerId] || {}
            ;(provider.models || []).forEach((model) => {
              if (model && model.id && Number.isFinite(model.contextWindow)) {
                map[providerId + '::' + model.id] = model.contextWindow
              }
            })
          })
        } catch (error) { /* 忽略 */ }
        return map
      }, [contextCfg])
      const set = (field, value) => { void form.set(field, value) }
      const [catalog, setCatalog] = React.useState(null)
      const [catalogError, setCatalogError] = React.useState('')
      React.useEffect(() => {
        let alive = true
        loadModels().then((value) => { if (alive) setCatalog(value) }).catch((error) => {
          if (alive) setCatalogError(String(error && error.message ? error.message : error))
        })
        return () => { alive = false }
      }, [])
      const subagentKey = cfg.subagentProvider && cfg.subagentModel
        ? cfg.subagentProvider + '::' + cfg.subagentModel
        : ''
      const subagentGroup = catalog && catalog.groups
        ? catalog.groups.find((group) => group.id === cfg.subagentProvider)
        : undefined
      const subagentModel = subagentGroup
        ? subagentGroup.models.find((model) => model.id === cfg.subagentModel)
        : undefined
      const subagentEfforts = (subagentModel && subagentModel.reasoning && subagentModel.reasoning.efforts) || []
      const selectSubagentModel = (value) => {
        if (!value) {
          form.mutate([
            { op: 'set', path: ['subagentProvider'], value: '' },
            { op: 'set', path: ['subagentModel'], value: '' },
            { op: 'set', path: ['subagentEffort'], value: '' }
          ])
          return
        }
        const parts = value.split('::')
        form.mutate([
          { op: 'set', path: ['subagentProvider'], value: parts[0] },
          { op: 'set', path: ['subagentModel'], value: parts.slice(1).join('::') },
          { op: 'set', path: ['subagentEffort'], value: '' }
        ])
      }
      const applyPreset = (preset) => {
        const ops = []
        Object.keys(preset.light).forEach((key) => {
          const field = key.charAt(0).toUpperCase() + key.slice(1)
          ops.push({ op: 'set', path: ['light' + field], value: preset.light[key] })
          ops.push({ op: 'set', path: ['dark' + field], value: preset.dark[key] })
        })
        void form.mutate(ops)
      }
      if (!cfg || cfg.colorsEnabled === undefined) {
        return h('div', { className: 'nan-root' }, h('p', { className: 'nan-sub' }, '正在读取配置…'))
      }
      return h('div', { className: 'nan-root' },
        h('div', { className: 'nan-head' },
          h('h1', { className: 'nan-title' }, '楠'),
          h('p', { className: 'nan-sub' }, 'DSH 增强套件：所有功能默认开启，改完即时生效，配置跟着账号跨设备同步。')),

        h(Section, { title: '功能开关', desc: '这里只放没有单独设置卡片的功能；其他功能开关在各自卡片里。关闭后对应功能立刻停止。' },
          h(Row, { title: '回车换行', desc: '开启后 Enter 换行，Ctrl / Cmd + Enter 发送，发送按钮照常可用。' },
            h(Switch, { checked: !!cfg.enterNewline, label: '回车换行', onChange: (v) => set('enterNewline', v) })),
          h(Row, { title: 'URL.canParse 兼容', desc: 'iOS Safari 16.x 缺少的 API，由 Host 在首页注入，关闭后需刷新页面。' },
            h(Switch, { checked: !!cfg.polyfillEnabled, label: 'URL.canParse 兼容', onChange: (v) => set('polyfillEnabled', v) })),
          h(Row, { title: '模型/思考参数胶囊', desc: '把输入框的模型按钮显示为「模型 · 思考等级」胶囊。' },
            h(Switch, { checked: cfg.modelChipEnabled !== false, label: '模型/思考参数胶囊', onChange: (v) => set('modelChipEnabled', v) })),
          h(Row, { title: '模型菜单上移', desc: '模型菜单在输入框上方右对齐展开，不挡输入框。' },
            h(Switch, { checked: cfg.modelMenuPlacementEnabled !== false, label: '模型菜单上移', onChange: (v) => set('modelMenuPlacementEnabled', v) })),
          h(Row, { title: '引用文本下移', desc: '选中文字后，「引用文本」按钮显示在选区下方。' },
            h(Switch, { checked: cfg.quoteBelowEnabled !== false, label: '引用文本下移', onChange: (v) => set('quoteBelowEnabled', v) })),
          h(Row, { title: '草稿附件跨刷新保留', desc: '刷新页面后自动恢复未发送的草稿附件（粘贴 / 拖入 / 选择）。' },
            h(Switch, { checked: cfg.draftAttachmentsEnabled !== false, label: '草稿附件跨刷新保留', onChange: (v) => set('draftAttachmentsEnabled', v) })),
          h(Row, { title: '子智能体模型卡片', desc: '子智能体页面顶部显示当前模型与思考等级卡片。' },
            h(Switch, { checked: cfg.subagentBadgeEnabled !== false, label: '子智能体模型卡片', onChange: (v) => set('subagentBadgeEnabled', v) }))),

        h(Section, { title: '子智能体模型（强制）', desc: '开启后把配置写入 profile 的 cordis.patch.yml，重启 dsh 后所有新建子智能体只能用这里选定的模型和思考等级；模型自己无法换模型。' },
          h(Row, { title: '启用', desc: '默认关闭；关闭后不写配置，子智能体沿用父对话的模型。' },
            h(Switch, { checked: !!cfg.subagentModelEnabled, label: '强制子智能体模型', onChange: (v) => set('subagentModelEnabled', v) })),
          h(Row, { title: '自动切换已创建的子智能体', desc: '默认开；开启后每 2 秒检查一次，运行中的子智能体下一步生效，不需要重启 dsh。' },
            h(Switch, { checked: cfg.subagentRunningSwitchEnabled !== false, label: '自动切换已创建的子智能体', onChange: (v) => set('subagentRunningSwitchEnabled', v) })),
          h(Row, { title: '模型', desc: catalogError ? '模型列表读取失败：' + catalogError : '子智能体只能用这个模型。' },
            h('select', {
              className: 'nan-input',
              value: subagentKey,
              onChange: (event) => selectSubagentModel(event.target.value)
            },
              h('option', { value: '' }, catalog ? '请选择模型' : '正在读取模型列表…'),
              (catalog && catalog.groups ? catalog.groups : []).flatMap((group) => group.models.map((model) => h('option', {
                key: group.id + '::' + model.id,
                value: group.id + '::' + model.id
              }, group.name + ' / ' + model.name))))),
          h(Row, { title: '思考等级', desc: '子智能体的推理强度；「模型默认」跟随模型自己的默认值。' },
            h('select', {
              className: 'nan-input',
              value: cfg.subagentEffort || '',
              onChange: (event) => set('subagentEffort', event.target.value)
            },
              h('option', { value: '' }, '模型默认'),
              subagentEfforts.map((effort) => h('option', { key: effort.id, value: effort.id }, effort.name)))),
          h(Row, { title: '显示颜色', desc: '子智能体页面模型卡片的颜色，亮色/暗色主题各一个。' },
            h('div', { className: 'nan-grid' },
              h(ColorField, { label: '亮色主题', value: cfg.subagentBadgeLight, onChange: (v) => set('subagentBadgeLight', v) }),
              h(ColorField, { label: '暗色主题', value: cfg.subagentBadgeDark, onChange: (v) => set('subagentBadgeDark', v) })))),

        h(PromptInjectSection, { form, cfg }),

        h(CompactionPolicySection, { form, cfg, catalog, contextWindows }),

        h(Section, { title: '工具行配色', desc: '动作名、图标、路径、文件大小、+N / −N 都能单独调；亮色和暗色各一套。' },
          h(Row, { title: '启用', desc: '关闭后不再给工具行上色，下方配色设置保留。' },
            h(Switch, { checked: !!cfg.colorsEnabled, label: '工具行配色', onChange: (v) => set('colorsEnabled', v) })),
          h('div', { className: 'nan-row' },
            h('div', { className: 'nan-row-text' },
              h('div', { className: 'nan-row-title' }, '生效的工具'),
              h('div', { className: 'nan-row-desc' }, '默认只给写入和编辑上色。'),
              h(ToolChips, { value: cfg.colorTools, onChange: (v) => set('colorTools', v) }))),
          h('div', { className: 'nan-row' },
            h('div', { className: 'nan-row-text' },
              h('div', { className: 'nan-row-title' }, '预设'),
              h('div', { className: 'nan-row-desc' }, '点一下套用整套配色，再逐项微调。'),
              h('div', { className: 'nan-preset' }, PALETTE_PRESETS.map((preset) => h('button', {
                key: preset.id, type: 'button', className: 'nan-btn', onClick: () => applyPreset(preset)
              }, preset.label))))),
          h('div', { className: 'nan-row' },
            h('div', { className: 'nan-row-text' },
              h('div', { className: 'nan-row-title' }, '字号与字重'),
              h('div', { className: 'nan-row-desc' }, '+N / −N 默认比正文小 2px，这里可以放大。'),
              h('div', { className: 'nan-grid' },
                h(TextField, { label: '+N / −N 字号', value: cfg.statSize, placeholder: '13px', onChange: (v) => set('statSize', v) }),
                h(NumberField, { label: '+N / −N 字重', value: cfg.statWeight, min: 300, max: 800, step: 100, onChange: (v) => set('statWeight', v) }),
                h(TextField, { label: '文件大小字号（留空跟随默认）', value: cfg.metaSize, placeholder: '', onChange: (v) => set('metaSize', v) })))),
          h('div', { className: 'nan-row' },
            h('div', { className: 'nan-row-text' },
              h('div', { className: 'nan-row-title' }, '亮色主题'),
              h(ColorGroup, { mode: 'light', cfg, set }))),
          h('div', { className: 'nan-row' },
            h('div', { className: 'nan-row-text' },
              h('div', { className: 'nan-row-title' }, '暗色主题'),
              h(ColorGroup, { mode: 'dark', cfg, set })))),

        h(Section, { title: '文件语言图标', desc: 'ZCode 同款 Material Icon，按扩展名匹配；认不出的文件用通用文档图标。' },
          h(Row, { title: '启用', desc: '关闭后隐藏文件名前的语言图标。' },
            h(Switch, { checked: !!cfg.langEnabled, label: '文件语言图标', onChange: (v) => set('langEnabled', v) })),
          h('div', { className: 'nan-row' },
            h('div', { className: 'nan-row-text' },
              h('div', { className: 'nan-row-title' }, '生效的工具'),
              h('div', { className: 'nan-row-desc' }, '默认写入、编辑、读取。'),
              h(ToolChips, { value: cfg.langTools, onChange: (v) => set('langTools', v) }))),
          h('div', { className: 'nan-grid' },
            h(NumberField, { label: '图标大小（px）', value: cfg.langSize, min: 10, max: 32, step: 1, onChange: (v) => set('langSize', v) }),
            h(NumberField, { label: '与文件名间距（px）', value: cfg.langGap, min: 0, max: 16, step: 1, onChange: (v) => set('langGap', v) }),
            h(TextField, { label: '垂直微调（CSS 值）', value: cfg.langAlign, placeholder: '-4px', onChange: (v) => set('langAlign', v) }))),

        h(Section, { title: '提问卡片缓存', desc: '按会话把作答进度存在浏览器本地，刷新后按原顺序回填。' },
          h(Row, { title: '启用', desc: '关闭后不再保存和恢复提问卡片的作答进度。' },
            h(Switch, { checked: !!cfg.qcacheEnabled, label: '提问卡片缓存', onChange: (v) => set('qcacheEnabled', v) })),
          h('div', { className: 'nan-grid' },
            h(NumberField, { label: '保留天数', value: cfg.qcacheExpireDays, min: 1, max: 365, step: 1, onChange: (v) => set('qcacheExpireDays', v) }),
            h(NumberField, { label: '每会话最多保留', value: cfg.qcacheMaxPerSession, min: 1, max: 200, step: 1, onChange: (v) => set('qcacheMaxPerSession', v) }))),

        h(Section, { title: '切后台刷新', desc: '后台停留超过阈值直接刷新；短停留但卡在「载入历史…」也会刷新。' },
          h(Row, { title: '启用', desc: '关闭后不再自动刷新页面。' },
            h(Switch, { checked: !!cfg.refreshEnabled, label: '切后台刷新', onChange: (v) => set('refreshEnabled', v) })),
          h('div', { className: 'nan-grid' },
            h(NumberField, { label: '后台停留阈值（秒）', value: cfg.hiddenThresholdSec, min: 5, max: 600, step: 5, onChange: (v) => set('hiddenThresholdSec', v) }),
            h(NumberField, { label: '卡住判定时长（秒）', value: cfg.stuckCheckSec, min: 1, max: 60, step: 1, onChange: (v) => set('stuckCheckSec', v) }),
            h(NumberField, { label: '轮询间隔（毫秒）', value: cfg.stuckTickMs, min: 100, max: 5000, step: 100, onChange: (v) => set('stuckTickMs', v) }))),

        h('div', { className: 'nan-foot' },
          h('span', null, '配置保存在 DSH 用户设置里，手机和电脑共用一套。'),
          h('button', {
            type: 'button', className: 'nan-btn', onClick: () => {
              void form.mutate(Object.keys(DEFAULT_CONFIG).map((key) => ({
                op: 'set', path: [key], value: DEFAULT_CONFIG[key]
              })))
            }
          }, '恢复默认')))
    }

    /** 「楠」面板里的提示词注入编辑区（原 dsh-prompt-inject 的整页编辑器合并而来）。 */
    function PromptInjectSection({ form, cfg }) {
      const hostContent = typeof cfg.promptContent === 'string' ? cfg.promptContent : ''
      const enabled = cfg.promptEnabled !== false
      const contentFile = typeof cfg.promptContentFile === 'string' ? cfg.promptContentFile : ''
      const [draft, setDraft] = React.useState(hostContent)
      const [dirty, setDirty] = React.useState(false)
      const [busy, setBusy] = React.useState(false)
      const [note, setNote] = React.useState('')

      // 用户没改过草稿时，跟随 Host 的最新值（保存成功或重新读取后同步）。
      React.useEffect(() => {
        if (!dirty) setDraft(hostContent)
      }, [hostContent, dirty])

      const run = async (label, action) => {
        if (busy) return false
        setBusy(true)
        setNote('正在' + label + '…')
        try {
          const ok = await action()
          setNote(ok ? label + '成功，下一回合生效' : label + '被 Host 拒绝，已回读最新值')
          return ok === true
        } catch (error) {
          setNote(label + '失败：' + String((error && error.message) || error))
          return false
        } finally {
          setBusy(false)
        }
      }

      const save = () => {
        const text = draft
        void run('保存', () => form.mutate([
          { op: 'set', path: ['promptContent'], value: text },
          { op: 'set', path: ['promptContentFile'], value: '' }
        ])).then((ok) => { if (ok) setDirty(false) })
      }

      const toggle = () => {
        void run(enabled ? '停用' : '启用', () => form.set('promptEnabled', !enabled))
      }

      const clear = () => {
        setDraft('')
        setDirty(false)
        void run('清空', () => form.mutate([
          { op: 'set', path: ['promptContent'], value: '' },
          { op: 'set', path: ['promptContentFile'], value: '' }
        ]))
      }

      const reload = () => {
        setDraft(hostContent)
        setDirty(false)
        setNote('已按 Host 当前值重新读取')
      }

      return h(Section, { title: '提示词注入', desc: '一段全局系统提示词，当前会话、子代理、工作流都会带上；保存后下一回合生效。' },
        h(Row, { title: '启用注入', desc: enabled ? '已启用' : '已停用' },
          h(Switch, { checked: enabled, label: '启用提示词注入', onChange: toggle })),
        contentFile ? h('p', { className: 'nan-note nan-warn' }, '当前配置还在读文件：' + contentFile + '。文件存在时它优先于这里的内容；点「保存」会改用内联正文并清空该字段。') : null,
        h('textarea', {
          className: 'nan-textarea',
          value: draft,
          spellCheck: false,
          placeholder: '例如：回复尽量简短；代码注释用中文；不确定的事情先说不确定。',
          onChange: (event) => { setDraft(event.target.value); setDirty(true); setNote('') }
        }),
        h('div', { className: 'nan-actions' },
          h('button', { type: 'button', className: 'nan-btn', disabled: busy, onClick: save }, dirty ? '保存修改' : '保存'),
          h('button', { type: 'button', className: 'nan-btn', disabled: busy, onClick: toggle }, enabled ? '停用注入' : '启用注入'),
          h('button', { type: 'button', className: 'nan-btn', disabled: busy, onClick: clear }, '清空'),
          h('button', { type: 'button', className: 'nan-btn', disabled: busy, onClick: reload }, '重新读取'),
          h('span', { className: 'nan-note' }, draft.length + ' 字符' + (dirty ? '（有未保存的修改）' : ''))),
        note ? h('p', { className: 'nan-note' }, note) : null,
        h('p', { className: 'nan-note' }, '提示词存在 dsh-nan-suite 的配置里（promptContent）。想改成读文件，把 promptContentFile 指到某个 .md 即可，每回合重新读。'))
    }

    function PanelIcon({ size }) {
      const edge = size || 16
      return h('svg', { width: edge, height: edge, viewBox: '0 0 24 24', 'aria-hidden': true },
        h('path', { fill: 'currentColor', d: 'M12 2c3.4 0 6 2.4 6 5.7 0 3.9-3.3 6.9-6 12.3C9.3 14.6 6 11.6 6 7.7 6 4.4 8.6 2 12 2Zm0 4v9', stroke: 'currentColor', strokeWidth: 1.4, fill: 'none' }))
    }

    /** 恢复默认用的基线值，与 Host schema 的默认值保持一致。 */
    const DEFAULT_CONFIG = {
      colorsEnabled: true,
      colorTools: ['write', 'edit'],
      statSize: '13px',
      statWeight: 500,
      metaSize: '',
      lightTitle: '#0F1115',
      lightTitleWeight: 600,
      lightIcon: '#0F1115',
      lightPath: '#0F1115',
      lightMeta: '#81858C',
      lightAdded: '#16A34A',
      lightRemoved: '#DC2626',
      darkTitle: '#F9FAFB',
      darkTitleWeight: 600,
      darkIcon: '#F9FAFB',
      darkPath: '#F9FAFB',
      darkMeta: '#ADB2B8',
      darkAdded: '#22C55E',
      darkRemoved: '#EF4444',
      langEnabled: true,
      langTools: ['write', 'edit', 'read'],
      langSize: 18,
      langGap: 8,
      langAlign: '-4px',
      enterNewline: true,
      qcacheEnabled: true,
      qcacheExpireDays: 7,
      qcacheMaxPerSession: 20,
      refreshEnabled: true,
      hiddenThresholdSec: 30,
      stuckCheckSec: 5,
      stuckTickMs: 500,
      subagentModelEnabled: false,
      subagentProvider: '',
      subagentModel: '',
      subagentEffort: '',
      subagentRunningSwitchEnabled: true,
      subagentBadgeLight: '#16A34A',
      subagentBadgeDark: '#22C55E',
      polyfillEnabled: true,
      modelChipEnabled: true,
      modelMenuPlacementEnabled: true,
      quoteBelowEnabled: true,
      draftAttachmentsEnabled: true,
      subagentBadgeEnabled: true,
      compactionPolicies: '',
      promptEnabled: true,
      promptContent: '',
      promptContentFile: '',
      promptOrder: 10300,
      promptComplete: false,
      promptInterpolate: false,
      promptTrim: true,
      promptTool: true
    }

    /* ============================================================
     * 四、插件入口
     * ============================================================ */

    // ---- 子智能体页面：显示当前模型与思考等级 ----
    function startSubagentModelBadge(ctx, getConfig, loadModels) {
      let catalogPromise = null
      let rendering = false
      const currentSessionId = () => {
        try {
          const raw = localStorage.getItem('dsh.sessions.current')
          if (raw) {
            const id = JSON.parse(raw).sessionId
            if (id) return id
          }
        } catch (error) { /* 忽略 */ }
        const row = document.querySelector('[data-row-key^="session:"][aria-selected="true"]')
        return row ? (row.getAttribute('data-row-key') || '').slice('session:'.length) : ''
      }
      const currentParentId = () => {
        try {
          const raw = localStorage.getItem('dsh.sessions.current')
          if (raw) {
            const parsed = JSON.parse(raw)
            if (parsed.subagentAddress && parsed.subagentAddress.parentSessionId) return parsed.subagentAddress.parentSessionId
            if (parsed.sessionId) return parsed.sessionId
          }
        } catch (error) { /* 忽略 */ }
        return currentSessionId()
      }
      const selectionCache = new Map()
      const readSelection = async (sessionId) => {
        if (!sessionId) return null
        if (selectionCache.has(sessionId)) return selectionCache.get(sessionId)
        let reference = null
        try {
          // retain 会打开会话并加载投影，读到的就是该会话实际记录的模型选择
          reference = ctx.sessions.retain(sessionId, { source: 'controllerOperation' })
          const binding = await reference.ready
          const face = binding.session.projections.faceOf('modelSelection')
          const view = face.getSnapshot()
          const selection = view && (view.next || view.lastUsed) ? (view.next || view.lastUsed) : null
          if (selection) selectionCache.set(sessionId, selection)
          return selection
        } catch (error) {
          return null
        } finally {
          if (reference) reference.release()
        }
      }
      const readSubagentCatalog = async (parentId) => {
        if (!parentId) return []
        try {
          // 列表快照里已经带着已 attach 会话的投影值，优先用这个
          const list = ctx.sessions.list.getSnapshot()
          const row = list && list.projectionsBySession ? list.projectionsBySession[parentId] : null
          const value = row && row.values ? row.values.subagentCatalog : null
          if (Array.isArray(value)) return value
        } catch (error) {
          // 退回 retain 读取
        }
        let reference = null
        try {
          reference = ctx.sessions.retain(parentId, { source: 'controllerOperation' })
          const binding = await reference.ready
          const value = binding.session.projections.faceOf('subagentCatalog').getSnapshot()
          return Array.isArray(value) ? value : value && Array.isArray(value.entries) ? value.entries : []
        } catch (error) {
          return []
        } finally {
          if (reference) reference.release()
        }
      }
      const displayText = async (selection) => {
        let name = selection.model
        let effort = selection.reasoningEffort || ''
        try {
          if (!catalogPromise) catalogPromise = loadModels()
          const catalog = await catalogPromise
          const group = catalog.groups.find((item) => item.id === selection.provider)
          const model = group && group.models.find((item) => item.id === selection.model)
          if (model) name = model.name
          if (effort && model && model.reasoning) {
            const found = model.reasoning.efforts.find((item) => item.id === effort)
            if (found) effort = found.name
          }
        } catch (error) {
          // 名称解析失败时退回 id
        }
        return effort ? name + ' · ' + effort : name
      }
      const render = async () => {
        if (rendering) return
        rendering = true
        try {
          const lineage = document.querySelector('[data-slot="conversation.session.header.lineage"]')
          const action = lineage ? lineage.querySelector('[data-subagent-action]') : null
          const existing = document.querySelector('[data-nan-subagent-model]')
          if (getConfig().subagentBadgeEnabled === false) {
            if (existing) existing.remove()
            return
          }
          if (!lineage || !action) {
            if (existing) existing.remove()
            return
          }
          const cfg = getConfig()
          const color = document.body.hasAttribute('data-ds-dark-theme')
            ? (cfg.subagentBadgeDark || '#22C55E')
            : (cfg.subagentBadgeLight || '#16A34A')
          // 实际读取子会话记录的模型选择，不拿配置值冒充
          const sessionId = currentSessionId()
          const selection = await readSelection(sessionId)
          const value = selection ? await displayText(selection) : '未记录'
          // 输入框上方优先；子智能体是只读 composer，没有完整卡片时依次退回 slot / 只读提示 / 标题行
          const composer = document.querySelector('[data-composer-card]')
            || document.querySelector('[data-slot="conversation.composer.bar"]')
            || document.querySelector('[role="status"]')
          const host = composer ? composer.parentElement : action ? action.parentElement : null
          if (!host) return
          let card = existing
          if (card && card.parentElement !== host) {
            card.remove()
            card = null
          }
          if (!card) {
            card = document.createElement('div')
            card.setAttribute('data-nan-subagent-model', '')
            card.style.cssText = 'display:flex;align-items:center;gap:8px;margin:8px 12px 0;padding:8px 12px;'
              + 'border-radius:10px;border:0.5px solid var(--nan-subagent-color);'
              + 'background:color-mix(in srgb, var(--nan-subagent-color) 10%, transparent);'
              + 'font-size:13px;font-weight:600;line-height:18px;'
            const label = document.createElement('span')
            label.textContent = '子智能体模型'
            label.style.cssText = 'flex:none;font-weight:400;font-size:11px;color:var(--dsw-alias-label-tertiary);'
            card.appendChild(label)
            const valueEl = document.createElement('span')
            valueEl.setAttribute('data-nan-subagent-value', '')
            card.appendChild(valueEl)
            if (composer && composer.parentElement === host) host.insertBefore(card, composer)
            else host.appendChild(card)
          }
          card.style.setProperty('--nan-subagent-color', color)
          const valueEl = card.querySelector('[data-nan-subagent-value]')
          if (valueEl) {
            if (valueEl.textContent !== value) valueEl.textContent = value
            valueEl.style.color = color
          }
          // 对话内的团队任务列表（0.3.0 起是会话面板的 shared-tasks 活动）每行显示 owner 子智能体实际模型
          const teamRows = Array.prototype.slice.call(
            document.querySelectorAll('[data-session-panel-activities="shared-tasks"] [data-activity-row]')
          )
          if (teamRows.length) {
            let tasks = []
            try {
              const list = ctx.sessions.list.getSnapshot()
              const row = list && list.projectionsBySession ? list.projectionsBySession[currentSessionId()] : null
              const team = row && row.values ? row.values.agentTeam : null
              tasks = team && Array.isArray(team.tasks) ? team.tasks : []
            } catch (error) {
              tasks = []
            }
            for (const row of teamRows) {
              const taskId = row.getAttribute('data-activity-row')
              const task = tasks.find((item) => item && String(item.id) === taskId)
              const ownerId = task && task.ownerId ? task.ownerId : ''
              const selection = ownerId ? await readSelection(ownerId) : null
              let tag = row.querySelector('[data-nan-team-model]')
              if (!selection) {
                if (tag) tag.remove()
                continue
              }
              const text = await displayText(selection)
              if (!tag) {
                tag = document.createElement('span')
                tag.setAttribute('data-nan-team-model', '')
                tag.style.cssText = 'margin-left:auto;flex:none;font-size:11px;line-height:16px;white-space:nowrap;'
                row.appendChild(tag)
              }
              if (tag.textContent !== text) tag.textContent = text
              tag.style.color = color
            }
          }
        } finally {
          rendering = false
        }
      }
      // 低频轮询而不是 MutationObserver：写卡片文本本身会触发 DOM 变化，
      // 用观察器会造成「写入 → 触发 → 再写入」的自激循环，把主线程卡死。
      setInterval(() => { void render() }, 1000)
      void render()
    }

    // ---- 模型菜单：在输入框上方展开，右对齐模型按钮，宽度按内容自适应 ----
    function installModelMenuPlacement(getConfig) {
      const placedProps = ['position', 'top', 'bottom', 'left', 'right', 'align-self', 'justify-self', 'width', 'max-width', 'max-height']
      const place = () => {
        const buttons = [...document.querySelectorAll('[data-slot="conversation.input.model"] button')]
        if (buttons.length === 0) return
        // 0.3.0 的模型菜单被包在 portal 容器 DIV 内，不再一定是 body 的直接子元素。
        const menus = [...document.querySelectorAll('[style*="--dsh-model-anchor"]')]
          .filter((node) => node.tagName !== 'BUTTON')
        for (const menu of menus) {
          if (getConfig().modelMenuPlacementEnabled === false) {
            for (const name of placedProps) menu.style.removeProperty(name)
            continue
          }
          const anchor = menu.style.getPropertyValue('--dsh-model-anchor')
          const button = buttons.find((item) => anchor !== '' && item.style.getPropertyValue('--dsh-model-anchor') === anchor) || buttons[0]
          const card = button.closest('[data-composer-card]')
          const cardRect = card ? card.getBoundingClientRect() : button.getBoundingClientRect()
          const buttonRect = button.getBoundingClientRect()
          const viewWidth = window.innerWidth
          const viewHeight = window.innerHeight
          // 底边留在输入框卡片上方 8px，避免盖住输入框；极端小视口保底 140px。
          const menuBottom = Math.max(140, Math.min(cardRect.top - 8, buttonRect.top - 8))
          // 菜单右缘对齐模型按钮右缘，向左扩展。
          const right = Math.max(12, Math.round(viewWidth - buttonRect.right))
          const maxWidth = Math.max(200, Math.min(280, Math.floor(buttonRect.right - 12), Math.floor(viewWidth - 24)))
          const maxHeight = Math.max(120, Math.min(360, Math.floor(menuBottom - 12)))
          const bottom = Math.max(8, Math.round(viewHeight - menuBottom))
          // 用内联 important 覆盖 DSH 的 anchor() 定位；iOS Safari 不支持 anchor() 也能落在正确位置。
          menu.style.setProperty('position', 'fixed', 'important')
          menu.style.setProperty('top', 'auto', 'important')
          menu.style.setProperty('bottom', bottom + 'px', 'important')
          menu.style.setProperty('left', 'auto', 'important')
          menu.style.setProperty('right', right + 'px', 'important')
          menu.style.setProperty('align-self', 'auto', 'important')
          menu.style.setProperty('justify-self', 'auto', 'important')
          // Safari 会把 fit-content 撑到可用宽度，菜单左缘贴屏；显式按内容宽度收缩并限制上限。
          menu.style.setProperty('width', 'max-content', 'important')
          menu.style.setProperty('max-width', maxWidth + 'px', 'important')
          menu.style.setProperty('max-height', maxHeight + 'px', 'important')
        }
      }
      const observer = new MutationObserver(place)
      observer.observe(document.body, { childList: true })
      window.addEventListener('resize', place)
      window.addEventListener('scroll', place, true)
      // 轻量轮询兜底：菜单内容（根面板/模型列表）切换或视口变化后重新定位。
      setInterval(place, 300)
      place()
    }

    // ---- 「引用文本」悬浮条：DSH 原本优先放选区上方，这里改放选区下方 ----
    function installQuoteBelowSelection(getConfig) {
      let lastTransform = ''
      const adjust = () => {
        const surface = document.querySelector('[data-text-interaction-surface]')
        if (!surface) return
        if (getConfig().quoteBelowEnabled === false) {
          if (lastTransform !== '') { surface.style.transform = ''; lastTransform = '' }
          return
        }
        if (surface.style.visibility !== 'visible') return
        const selection = window.getSelection()
        if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return
        const rect = selection.getRangeAt(0).getBoundingClientRect()
        if (rect.width === 0 && rect.height === 0) return
        const surfaceRect = surface.getBoundingClientRect()
        // 下方放不下时保留 DSH 原来的上方位置
        if (rect.bottom + 8 + surfaceRect.height > window.innerHeight - 8) {
          if (lastTransform !== '') { surface.style.transform = ''; lastTransform = '' }
          return
        }
        let ty = 0
        const transform = getComputedStyle(surface).transform
        if (transform && transform !== 'none') {
          try { ty = new DOMMatrixReadOnly(transform).m42 } catch (error) { ty = 0 }
        }
        ty += rect.bottom + 8 - surfaceRect.top
        const value = 'translateY(' + Math.round(ty) + 'px)'
        if (value !== lastTransform) {
          surface.style.transform = value
          lastTransform = value
        }
      }
      document.addEventListener('selectionchange', () => setTimeout(adjust, 30))
      window.addEventListener('scroll', adjust, true)
      window.addEventListener('resize', adjust)
      // DSH 的 place() 会写 style.top，监听 style 变化赶在绘制前把悬浮条挪到选区下方。
      new MutationObserver(adjust).observe(document.body, {
        subtree: true, childList: true, attributes: true, attributeFilter: ['style']
      })
      setInterval(adjust, 150)
      adjust()
    }

    // ---- 草稿附件跨刷新保留：DSH 的草稿附件只在内存里，刷新就丢 ----
    // 把粘贴/拖入/选择的附件存进 IndexedDB，刷新后重新派发一次粘贴事件补回输入框。
    function installDraftAttachmentPersistence(getConfig) {
      if (typeof indexedDB === 'undefined') return
      const enabled = () => getConfig().draftAttachmentsEnabled !== false
      const DB_NAME = 'dsh-nan-suite-draft-files'
      const STORE_NAME = 'drafts'
      let dbPromise = null
      let restoringPaste = false

      const openDb = () => {
        if (dbPromise !== null) return dbPromise
        dbPromise = new Promise((resolve) => {
          try {
            const request = indexedDB.open(DB_NAME, 1)
            request.onupgradeneeded = () => {
              if (!request.result.objectStoreNames.contains(STORE_NAME)) {
                request.result.createObjectStore(STORE_NAME, { keyPath: 'sessionId' })
              }
            }
            request.onsuccess = () => resolve(request.result)
            request.onerror = () => resolve(null)
            request.onblocked = () => resolve(null)
          } catch (error) {
            resolve(null)
          }
        })
        return dbPromise
      }

      const readRecord = (sessionId) => new Promise((resolve) => {
        openDb().then((db) => {
          if (!db) return resolve(null)
          try {
            const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(sessionId)
            request.onsuccess = () => resolve(request.result || null)
            request.onerror = () => resolve(null)
          } catch (error) {
            resolve(null)
          }
        })
      })

      const writeRecord = (sessionId, items) => new Promise((resolve) => {
        openDb().then((db) => {
          if (!db) return resolve(false)
          try {
            const tx = db.transaction(STORE_NAME, 'readwrite')
            tx.objectStore(STORE_NAME).put({ sessionId, items, updatedAt: Date.now() })
            tx.oncomplete = () => resolve(true)
            tx.onerror = () => resolve(false)
            tx.onabort = () => resolve(false)
          } catch (error) {
            resolve(false)
          }
        })
      })

      const deleteRecord = (sessionId) => new Promise((resolve) => {
        openDb().then((db) => {
          if (!db) return resolve(false)
          try {
            const tx = db.transaction(STORE_NAME, 'readwrite')
            tx.objectStore(STORE_NAME).delete(sessionId)
            tx.oncomplete = () => resolve(true)
            tx.onerror = () => resolve(false)
          } catch (error) {
            resolve(false)
          }
        })
      })

      const getSessionId = () => {
        try {
          const raw = localStorage.getItem('dsh.sessions.current')
          if (raw) {
            const parsed = JSON.parse(raw)
            if (parsed && parsed.sessionId) return parsed.sessionId
          }
        } catch (error) { /* 忽略 */ }
        const row = document.querySelector('[data-row-key^="session:"][aria-selected="true"]')
        return row ? (row.getAttribute('data-row-key') || '').slice('session:'.length) : ''
      }

      const appendFiles = async (fileList) => {
        if (!enabled()) return
        const files = Array.from(fileList || [])
        if (files.length === 0) return
        const sessionId = getSessionId()
        if (!sessionId) return
        const record = await readRecord(sessionId)
        const items = record && Array.isArray(record.items) ? record.items.slice() : []
        for (const file of files) {
          items.push({
            name: file.name || 'attachment',
            type: file.type || '',
            lastModified: file.lastModified || 0,
            blob: file
          })
        }
        await writeRecord(sessionId, items)
      }

      document.addEventListener('paste', (event) => {
        if (restoringPaste) return
        const files = event.clipboardData && event.clipboardData.files
        if (files && files.length > 0) void appendFiles(files)
      }, true)
      document.addEventListener('drop', (event) => {
        const files = event.dataTransfer && event.dataTransfer.files
        if (files && files.length > 0) void appendFiles(files)
      }, true)
      document.addEventListener('change', (event) => {
        const target = event.target
        if (target && target.type === 'file' && target.files && target.files.length > 0) void appendFiles(target.files)
      }, true)

      const restoredSessions = new Set()
      let restoring = false

      const tryRestore = async () => {
        if (!enabled()) return
        if (restoring) return
        const sessionId = getSessionId()
        if (!sessionId || restoredSessions.has(sessionId)) return
        const editor = document.querySelector('[contenteditable="true"][role="textbox"]')
        if (!editor) return
        restoring = true
        try {
          const record = await readRecord(sessionId)
          if (!record || !Array.isArray(record.items) || record.items.length === 0) return
          const rail = document.querySelector('[aria-label="待发送附件"]')
          if (rail && rail.childElementCount > 0) {
            restoredSessions.add(sessionId)
            return
          }
          const dataTransfer = new DataTransfer()
          for (const item of record.items) {
            const file = new File([item.blob], item.name || 'attachment', {
              type: item.type || '',
              lastModified: item.lastModified || Date.now()
            })
            dataTransfer.items.add(file)
          }
          restoringPaste = true
          try {
            editor.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dataTransfer, bubbles: true, cancelable: true }))
          } finally {
            restoringPaste = false
          }
          await new Promise((resolve) => setTimeout(resolve, 600))
          const after = document.querySelector('[aria-label="待发送附件"]')
          if (after && after.childElementCount > 0) restoredSessions.add(sessionId)
        } finally {
          restoring = false
        }
      }

      // 附件已恢复后，把 DSH 那条「部分草稿附件已失效」的安抚提示清掉，避免误导。
      const removeStaleNotice = () => {
        const nodes = [...document.querySelectorAll('span, div, p')].filter((element) =>
          element.children.length === 0 && /部分草稿附件已失效|Some draft attachments are no longer available/.test(element.textContent || ''))
        for (const node of nodes) {
          const toast = node.closest('[class*="toast"]') || node.parentElement
          if (toast) toast.style.display = 'none'
        }
      }

      const cleanup = async () => {
        if (!enabled()) return
        const sessionId = getSessionId()
        if (!sessionId || !restoredSessions.has(sessionId)) return
        const rail = document.querySelector('[aria-label="待发送附件"]')
        if (rail && rail.childElementCount > 0) {
          removeStaleNotice()
          return
        }
        restoredSessions.delete(sessionId)
        await deleteRecord(sessionId)
      }

      setInterval(() => { void tryRestore(); void cleanup() }, 700)
      void tryRestore()
    }

    /** 设计台在手机上默认「多设备」并排（多个 iframe），iOS WebKit 内存小会整页崩；把没有显式选过的 ddp-multi:* 默认当 off。 */
    function patchDesignStudioMobileMulti() {
      try {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
        if (!window.matchMedia('(pointer: coarse) and (hover: none)').matches || window.innerWidth > 1023) return
        const proto = window.Storage && window.Storage.prototype
        if (!proto || proto.__nanDesignMultiPatched) return
        const originalGet = proto.getItem
        proto.getItem = function (key) {
          const value = originalGet.call(this, key)
          if (value === null && typeof key === 'string' && key.startsWith('ddp-multi:')) return 'off'
          return value
        }
        proto.__nanDesignMultiPatched = true
      } catch (error) { /* 忽略 */ }
    }

    function apply(ctx) {
      patchDesignStudioMobileMulti()
      installPanelStyles()
      const form = ctx.configForms.get(NS)
      const contextForm = ctx.configForms.get('llm-pi-ai')
      const loadModels = async () => {
        const response = await ctx.remote.models.catalog()
        if (!response || response.ok !== true) {
          throw new Error(response && response.error && response.error.message ? response.error.message : '模型目录不可用')
        }
        return response.value
      }

      // 配置订阅：任何一项改了都重新应用样式/图标
      const sync = () => {
        runtimeConfig = form.getSnapshot().value || {}
        applyColorCss(runtimeConfig)
        decorateLangIcons(runtimeConfig)
        applyModelChipStyle(runtimeConfig)
      }
      form.subscribe(sync)
      sync()

      startLangIcons(runtimeConfig)
      installEnterNewline(() => runtimeConfig)
      installRefresh(() => runtimeConfig)
      startQuestionCache(() => runtimeConfig)
      startSubagentModelBadge(ctx, () => runtimeConfig, loadModels)
      installModelMenuPlacement(() => runtimeConfig)
      installQuoteBelowSelection(() => runtimeConfig)
      installDraftAttachmentPersistence(() => runtimeConfig)

      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: PANEL_ID,
        inject: () => ({ form, loadModels, contextForm })
      }, Panel))

      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 20,
        label: '楠'
      }, PanelIcon))
    }

    // 提问缓存实现：按会话把提问卡片的作答进度写进 localStorage，
    // 刷新后按题号顺序模拟点击/输入回填。逻辑与油猴脚本保持一致。
    function installQuestionCache(getConfig) {
      var CACHE_KEY = 'dsh.question-cache.v1'
      var CACHE_VERSION = 1
      var DEBUG = false
      var restoring = false
      var clickTimer = 0
      var inputTimer = 0
      var scanTimer = 0
      var pendingClear = {}
      var recentlyRestored = {}
      var restoreAttempted = {}
      var observer = null
      var pollTimer = 0

      function log() {
        if (!DEBUG) return
        try {
          var args = Array.prototype.slice.call(arguments)
          args.unshift('[楠·提问缓存]')
          console.debug.apply(console, args)
        } catch (error) { /* 忽略 */ }
      }

      function now() { return Date.now() }
      function sleep(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms) }) }

      function getSessionId() {
        try {
          var raw = localStorage.getItem('dsh.sessions.current')
          if (raw) {
            var id = JSON.parse(raw).sessionId
            if (id) return id
          }
        } catch (error) { /* 忽略 */ }
        var row = document.querySelector('[data-row-key^="session:"][aria-selected="true"]')
        if (row) {
          var key = row.getAttribute('data-row-key') || ''
          return key.slice('session:'.length) || 'unknown'
        }
        return 'unknown'
      }

      function loadStore() {
        var store = null
        try { store = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null') } catch (error) { store = null }
        if (!store || store.v !== CACHE_VERSION || !store.sessions || typeof store.sessions !== 'object') {
          return { v: CACHE_VERSION, sessions: {} }
        }
        return store
      }

      function saveStore(store) {
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(store)) } catch (error) { log('写入缓存失败', error) }
      }

      function pruneStore(store) {
        var cfg = getConfig()
        var expire = Math.max(1, cfg.qcacheExpireDays || 7) * 24 * 60 * 60 * 1000
        var t = now()
        Object.keys(store.sessions).forEach(function (sessionId) {
          var sess = store.sessions[sessionId]
          if (!sess || typeof sess !== 'object') { delete store.sessions[sessionId]; return }
          Object.keys(sess).forEach(function (fp) {
            var entry = sess[fp]
            if (!entry || !entry.updatedAt || t - entry.updatedAt > expire) delete sess[fp]
          })
          if (!Object.keys(sess).length) delete store.sessions[sessionId]
        })
      }

      function trimSession(sess) {
        var limit = Math.max(1, getConfig().qcacheMaxPerSession || 20)
        var list = Object.keys(sess).map(function (fp) { return { fp: fp, at: (sess[fp] && sess[fp].updatedAt) || 0 } })
        list.sort(function (a, b) { return a.at - b.at })
        while (list.length > limit) {
          var item = list.shift()
          delete sess[item.fp]
        }
      }

      function updatePage(sessionId, fp, pageIndex, total) {
        var store = loadStore()
        var sess = store.sessions[sessionId]
        if (!sess || !sess[fp]) return
        sess[fp].page = pageIndex
        if (total) sess[fp].total = total
        sess[fp].updatedAt = now()
        saveStore(store)
      }

      function removeEntry(sessionId, fp) {
        var store = loadStore()
        var sess = store.sessions[sessionId]
        if (!sess || !sess[fp]) return
        delete sess[fp]
        if (!Object.keys(sess).length) delete store.sessions[sessionId]
        saveStore(store)
      }

      function readProgress(frame) {
        var footer = frame.querySelector('footer')
        if (!footer) return null
        var spans = footer.querySelectorAll('span')
        for (var i = 0; i < spans.length; i += 1) {
          var match = (spans[i].textContent || '').trim().match(/^(\d+)\s*\/\s*(\d+)$/)
          if (match) return { index: parseInt(match[1], 10) - 1, total: parseInt(match[2], 10) }
        }
        return null
      }

      function readState(frame) {
        var progress = readProgress(frame)
        if (!progress) return null
        var rows = Array.prototype.slice.call(frame.querySelectorAll('[data-option-row]'))
        var selected = []
        var multi = false
        rows.forEach(function (row, index) {
          var btn = row.querySelector('button[role="radio"], button[role="checkbox"]')
          if (!btn) return
          if (btn.getAttribute('role') === 'checkbox') multi = true
          if (btn.getAttribute('aria-checked') === 'true') selected.push(index)
        })
        var textarea = frame.querySelector('textarea')
        return {
          index: progress.index,
          total: progress.total,
          selected: selected,
          text: textarea ? textarea.value : '',
          multi: multi
        }
      }

      function pagerButtons(frame) {
        var footer = frame.querySelector('footer')
        if (!footer) return { prev: null, next: null }
        var labeled = Array.prototype.slice.call(footer.querySelectorAll('button')).filter(function (btn) {
          return !!btn.getAttribute('aria-label')
        })
        var prev = null
        var next = null
        labeled.forEach(function (btn) {
          var label = btn.getAttribute('aria-label') || ''
          if (!prev && /上一|prev/i.test(label)) prev = btn
          if (!next && /下一|next/i.test(label)) next = btn
        })
        if (!prev && labeled.length > 0) prev = labeled[0]
        if (!next && labeled.length > 1) next = labeled[1]
        return { prev: prev, next: next }
      }

      function actionButtons(frame) {
        var footer = frame.querySelector('footer')
        if (!footer) return []
        return Array.prototype.slice.call(footer.querySelectorAll('button')).filter(function (btn) {
          return !btn.getAttribute('aria-label')
        })
      }

      function questionSeq(frame) {
        var key = frame.getAttribute('data-question-key') || ''
        var match = key.match(/:(\d+)$/)
        return match ? match[1] : ''
      }

      function hashString(str) {
        var hash = 2166136261
        for (var i = 0; i < str.length; i += 1) {
          hash ^= str.charCodeAt(i)
          hash = Math.imul(hash, 16777619)
        }
        return (hash >>> 0).toString(36)
      }

      function contentFingerprint(frame, state) {
        var titleEl = frame.querySelector('h2')
        var title = titleEl ? (titleEl.textContent || '').trim() : ''
        var labels = []
        var rows = frame.querySelectorAll('[data-option-row]')
        for (var i = 0; i < rows.length; i += 1) {
          var btn = rows[i].querySelector('button[role="radio"], button[role="checkbox"]')
          if (!btn) return null
          labels.push((btn.getAttribute('aria-label') || '').trim())
        }
        if (!title || !labels.length) return null
        var index = state && typeof state.index === 'number' ? state.index : ''
        var total = state && state.total ? state.total : ''
        return hashString(index + '\u0002' + total + '\u0002' + title + '\u0002' + labels.join('\u0001'))
      }

      function fingerprint(frame, state) {
        var seq = questionSeq(frame)
        var total = state && state.total ? state.total : ''
        if (seq && total) return hashString('seq|' + seq + '|' + total)
        var content = contentFingerprint(frame, state)
        return content ? 'c' + content : null
      }

      function hasContent(entry) {
        if (!entry) return false
        if (entry.page > 0) return true
        var keys = Object.keys(entry.answers || {})
        for (var i = 0; i < keys.length; i += 1) {
          var answer = entry.answers[keys[i]]
          if (!answer) continue
          if ((answer.selected && answer.selected.length) || (answer.text && answer.text.trim()) || answer.skipped) return true
        }
        return false
      }

      function persist(frame, state, pageIndex, sessionId, fp) {
        if (restoring || !state) return
        if (!getConfig().qcacheEnabled) return
        sessionId = sessionId || getSessionId()
        fp = fp || fingerprint(frame, state)
        if (!fp) return
        var store = loadStore()
        pruneStore(store)
        var sess = store.sessions[sessionId] || (store.sessions[sessionId] = {})
        var entry = sess[fp] || { key: frame.getAttribute('data-question-key') || '', total: state.total, answers: {}, page: 0, updatedAt: 0 }
        if (!entry.answers) entry.answers = {}
        var index = typeof pageIndex === 'number' ? pageIndex : state.index
        entry.answers[index] = { selected: state.selected.slice(), text: state.text, skipped: !!state.skipped }
        entry.page = state.index
        entry.total = state.total
        entry.key = frame.getAttribute('data-question-key') || entry.key
        if (state.index === 0) {
          var live = readState(frame)
          if (live && live.index === 0) {
            var contentFp = contentFingerprint(frame, state)
            if (contentFp) entry.contentFp = contentFp
          }
        }
        entry.updatedAt = now()
        sess[fp] = entry
        trimSession(sess)
        saveStore(store)
      }

      function setText(frame, text) {
        var textarea = frame.querySelector('textarea')
        if (!textarea) return
        var descriptor = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')
        if (descriptor && descriptor.set) descriptor.set.call(textarea, text)
        else textarea.value = text
        textarea.dispatchEvent(new Event('input', { bubbles: true }))
        textarea.dispatchEvent(new Event('change', { bubbles: true }))
      }

      async function waitForIndexChange(frame, prevIndex, timeoutMs) {
        var deadline = now() + (timeoutMs || 1000)
        while (now() < deadline) {
          var state = readState(frame)
          if (state && state.index !== prevIndex) return state
          await sleep(60)
        }
        return readState(frame)
      }

      async function gotoPage(frame, target) {
        for (var guard = 0; guard < 40; guard += 1) {
          var state = readState(frame)
          if (!state) return
          if (state.index === target) return
          var pager = pagerButtons(frame)
          if (state.index > target) {
            if (!pager.prev || pager.prev.disabled) return
            pager.prev.click()
          } else {
            if (!pager.next || pager.next.disabled) return
            pager.next.click()
          }
          await waitForIndexChange(frame, state.index, 1000)
        }
      }

      async function applyAnswer(frame, index, answer) {
        var state = readState(frame)
        if (!state || state.index !== index) return
        var rows = Array.prototype.slice.call(frame.querySelectorAll('[data-option-row]'))
        var wanted = (answer.selected || []).slice()
        var wantedText = answer.text || ''
        var isLast = index >= state.total - 1

        if (answer.skipped) {
          if (!isLast) {
            var skipBtn = actionButtons(frame)[0]
            if (skipBtn) {
              var beforeSkip = readState(frame)
              skipBtn.click()
              await waitForIndexChange(frame, beforeSkip ? beforeSkip.index : index, 1000)
            }
          }
          return
        }

        if (!state.multi) {
          if (wanted.length > 0) {
            var row = rows[wanted[0]]
            var btn = row ? row.querySelector('button[role="radio"], button[role="checkbox"]') : null
            if (btn) {
              btn.click()
              await waitForIndexChange(frame, index, 1000)
            }
          } else if (wantedText) {
            if (state.text !== wantedText) setText(frame, wantedText)
            await sleep(120)
            if (!isLast) {
              var next1 = pagerButtons(frame).next
              if (next1 && !next1.disabled) {
                var from1 = readState(frame)
                next1.click()
                await waitForIndexChange(frame, from1 ? from1.index : index, 1000)
              }
            }
          } else if (!isLast) {
            var next2 = pagerButtons(frame).next
            if (next2 && !next2.disabled) {
              var from2 = readState(frame)
              next2.click()
              await waitForIndexChange(frame, from2 ? from2.index : index, 1000)
            }
          }
          return
        }

        var optionCount = rows.length
        for (var i = 0; i < optionCount; i += 1) {
          var freshRows = frame.querySelectorAll('[data-option-row]')
          var item = freshRows[i] ? freshRows[i].querySelector('button[role="radio"], button[role="checkbox"]') : null
          if (!item) continue
          var checked = item.getAttribute('aria-checked') === 'true'
          var want = wanted.indexOf(i) >= 0
          if (checked !== want) {
            item.click()
            await sleep(150)
          }
        }
        var current = readState(frame)
        if (current && current.text !== wantedText) {
          setText(frame, wantedText)
          await sleep(120)
        }
        if (!isLast) {
          var next = pagerButtons(frame).next
          if (next && !next.disabled) {
            var from3 = readState(frame)
            next.click()
            await waitForIndexChange(frame, from3 ? from3.index : index, 1000)
          }
        }
      }

      function maxAnswerIndex(entry) {
        var max = -1
        Object.keys(entry.answers || {}).forEach(function (key) {
          var answer = entry.answers[key]
          if (!answer) return
          if ((answer.selected && answer.selected.length) || (answer.text && answer.text.trim()) || answer.skipped) {
            var index = parseInt(key, 10)
            if (index > max) max = index
          }
        })
        return max
      }

      async function restoreCard(frame, sessionId, fp, entry) {
        restoring = true
        try {
          if (!frame.querySelector('textarea')) {
            var toggle = frame.querySelector('header button')
            if (toggle) {
              toggle.click()
              await sleep(260)
            }
          }
          var state = readState(frame)
          if (!state || state.total !== entry.total) return false
          var targetPage = Math.min(entry.page || 0, state.total - 1)
          if (entry.contentFp && state.index !== 0) {
            await gotoPage(frame, 0)
            state = readState(frame)
          }
          if (entry.contentFp && state && state.index === 0) {
            var currentContent = contentFingerprint(frame, state)
            if (currentContent && currentContent !== entry.contentFp) return false
          }
          var restoreUntil = Math.max(targetPage, maxAnswerIndex(entry))
          for (var i = 0; i <= restoreUntil; i += 1) {
            await gotoPage(frame, i)
            var answer = entry.answers[i]
            if (answer) await applyAnswer(frame, i, answer)
            else if (i < state.total - 1) {
              var nextBtn = pagerButtons(frame).next
              if (nextBtn && !nextBtn.disabled) {
                var before = readState(frame)
                nextBtn.click()
                await waitForIndexChange(frame, before ? before.index : i, 1000)
              }
            }
          }
          await gotoPage(frame, targetPage)
          frame.__nanQcRestored = true
          recentlyRestored[sessionId + '|' + fp] = now()
          return true
        } catch (error) {
          log('恢复失败', error)
          return false
        } finally {
          restoring = false
        }
      }

      function markPendingClear(frame, sessionId, fp) {
        pendingClear[fp] = { key: frame.getAttribute('data-question-key') || '', sessionId: sessionId, at: now() }
      }

      function checkPendingClear() {
        var t = now()
        Object.keys(pendingClear).forEach(function (fp) {
          var info = pendingClear[fp]
          if (!info) return
          if (t - info.at < 800) return
          var selector = '[data-question-key="' + String(info.key).replace(/"/g, '\\"') + '"]'
          var stillThere = false
          try { stillThere = !!document.querySelector(selector) } catch (error) { stillThere = false }
          if (!stillThere) {
            removeEntry(info.sessionId, fp)
            delete pendingClear[fp]
          } else if (t - info.at > 30000) {
            delete pendingClear[fp]
          }
        })
      }

      function classifyButton(frame, btn) {
        var role = btn.getAttribute('role')
        if (role === 'radio' || role === 'checkbox') return 'option'
        var footer = frame.querySelector('footer')
        if (footer && footer.contains(btn)) {
          var label = btn.getAttribute('aria-label')
          if (label) {
            if (/上一|prev/i.test(label)) return 'prev'
            if (/下一|next/i.test(label)) return 'next'
            return 'other'
          }
          var actions = actionButtons(frame)
          if (btn === actions[0]) return 'skip'
          if (btn === actions[1]) return 'primary'
          return 'other'
        }
        var header = frame.querySelector('header')
        if (header && header.contains(btn)) {
          var headerButtons = Array.prototype.slice.call(header.querySelectorAll('button'))
          if (btn === headerButtons[1]) return 'dismiss'
          return 'toggle'
        }
        return 'other'
      }

      function onUserClick(frame, before, after, kind, optionIndex) {
        var sessionId = getSessionId()
        var fp = fingerprint(frame, before)
        if (!fp) return
        if (kind === 'dismiss') return
        if (kind === 'primary' || kind === 'skip') {
          if (before.index >= before.total - 1) return
        }
        if (kind === 'option') {
          if (after && after.index !== before.index) {
            var picked = { index: before.index, total: before.total, selected: [], text: '', multi: false, skipped: false }
            if (typeof optionIndex === 'number' && optionIndex >= 0) picked.selected = [optionIndex]
            persist(frame, picked, before.index, sessionId, fp)
            updatePage(sessionId, fp, after.index, after.total)
            return
          }
          if (after) persist(frame, after, after.index, sessionId, fp)
          return
        }
        if (kind === 'skip') {
          before.skipped = true
          before.selected = []
          before.text = ''
        }
        persist(frame, before, before.index, sessionId, fp)
        if (after && after.index !== before.index) updatePage(sessionId, fp, after.index, after.total)
      }

      function onClick(event) {
        if (restoring || !getConfig().qcacheEnabled) return
        var target = event.target
        if (!target || !target.closest) return
        var btn = target.closest('button')
        if (!btn) return
        var frame = btn.closest('[data-question-key]')
        if (!frame) return
        var before = readState(frame)
        if (!before) return
        var kind = classifyButton(frame, btn)
        if (kind === 'other' || kind === 'toggle') return

        if (kind === 'dismiss' || ((kind === 'primary' || kind === 'skip') && before.index >= before.total - 1)) {
          var sessionId = getSessionId()
          var fpClear = fingerprint(frame, before)
          if (fpClear) markPendingClear(frame, sessionId, fpClear)
        }

        var optionIndex = -1
        if (kind === 'option') {
          var row = btn.closest('[data-option-row]')
          if (row) {
            var rows = Array.prototype.slice.call(frame.querySelectorAll('[data-option-row]'))
            optionIndex = rows.indexOf(row)
          }
        }
        clearTimeout(clickTimer)
        clickTimer = setTimeout(function () {
          if (restoring || !frame.isConnected) return
          var after = readState(frame)
          onUserClick(frame, before, after, kind, optionIndex)
        }, 120)
      }

      function onInput(event) {
        if (restoring || !getConfig().qcacheEnabled) return
        var target = event.target
        if (!target || target.tagName !== 'TEXTAREA') return
        var frame = target.closest ? target.closest('[data-question-key]') : null
        if (!frame) return
        clearTimeout(inputTimer)
        inputTimer = setTimeout(function () {
          if (restoring) return
          var state = readState(frame)
          if (state) persist(frame, state, state.index)
        }, 400)
      }

      function findEntry(sess, frame, state) {
        var fp = fingerprint(frame, state)
        if (fp && sess[fp]) return { fp: fp, entry: sess[fp] }
        if (state.index === 0) {
          var contentFp = contentFingerprint(frame, state)
          if (contentFp) {
            var keys = Object.keys(sess)
            for (var i = 0; i < keys.length; i += 1) {
              if (sess[keys[i]] && sess[keys[i]].contentFp === contentFp) return { fp: keys[i], entry: sess[keys[i]] }
            }
          }
        }
        return null
      }

      function scanCards() {
        if (restoring || !getConfig().qcacheEnabled) return
        var sessionId = getSessionId()
        var store = loadStore()
        var sess = store.sessions[sessionId] || {}
        var frames = document.querySelectorAll('[data-question-key]')
        for (var i = 0; i < frames.length; i += 1) {
          var frame = frames[i]
          if (frame.__nanQcRestored) continue
          var state = readState(frame)
          if (!state) continue
          var fp = fingerprint(frame, state)
          if (!fp) continue
          var mark = sessionId + '|' + fp
          if (restoreAttempted[mark]) continue
          restoreAttempted[mark] = true
          var hit = findEntry(sess, frame, state)
          if (!hit || !hasContent(hit.entry)) continue
          var stamp = recentlyRestored[mark]
          if (stamp && now() - stamp < 10000) continue
          void restoreCard(frame, sessionId, hit.fp, hit.entry)
          return
        }
      }

      function start() {
        if (!document.documentElement) {
          setTimeout(start, 10)
          return
        }
        var store = loadStore()
        pruneStore(store)
        saveStore(store)
        document.addEventListener('click', onClick, true)
        document.addEventListener('input', onInput, true)
        observer = new MutationObserver(function () {
          clearTimeout(scanTimer)
          scanTimer = setTimeout(function () {
            scanCards()
            checkPendingClear()
          }, 150)
        })
        observer.observe(document.documentElement, { childList: true, subtree: true })
        pollTimer = setInterval(function () {
          scanCards()
          checkPendingClear()
        }, 700)
        scanCards()
        checkPendingClear()
      }

      start()

      return function dispose() {
        document.removeEventListener('click', onClick, true)
        document.removeEventListener('input', onInput, true)
        if (observer) observer.disconnect()
        clearInterval(pollTimer)
        clearTimeout(scanTimer)
        clearTimeout(clickTimer)
        clearTimeout(inputTimer)
      }
    }

    function startQuestionCache(getConfig) {
      if (typeof window.__nanSuiteQuestionCache === 'function') return
      window.__nanSuiteQuestionCache = window.__nanSuiteQuestionCache || installQuestionCache(getConfig)
    }

    return {
      inject: ['slots', 'configForms', 'sessions', 'remote', 'remote.models'],
      apply
    }
  }
})
